import { db, auth } from './firebase';
import { ref, update, serverTimestamp, get } from 'firebase/database';

export interface UserProfileData {
  displayName?: string;
  username?: string;
  website?: string;
  biography?: string;
  gender?: string;
  avatarId?: string;
  photoUrl?: string | null;
  updatedAt?: number;
}

const PROFILE_KEY_PREFIX = 'garuda_profile_';

export function getLocalProfile(uid: string): UserProfileData | null {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(`${PROFILE_KEY_PREFIX}${uid}`);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Ignore JSON or localStorage parse errors
  }
  return null;
}

/**
 * Synchronizes any cached local posts with the updated profile
 * so that all posts authored by this user instantly display matching avatar, name, and username.
 */
export function syncLocalPostsWithProfile(uid: string, profile: Partial<UserProfileData>) {
  try {
    const rawPosts = localStorage.getItem('garuda_local_posts');
    if (!rawPosts) return;
    const posts = JSON.parse(rawPosts);
    if (!Array.isArray(posts) || posts.length === 0) return;

    let hasChanges = false;
    const updatedPosts = posts.map((post: any) => {
      const isDewangga = uid === 'dewanggamiliarder' || 
                         (auth.currentUser?.email && auth.currentUser.email.toLowerCase().includes('dewanggamiliarder'));
      
      const isMatch = post.authorUid === uid || 
                      (auth.currentUser?.uid && post.authorUid === auth.currentUser.uid) ||
                      (profile.username && post.author && post.author.toLowerCase() === profile.username.toLowerCase()) ||
                      (isDewangga && (post.author === 'dewanggamiliarder' || post.author === 'BrusaSekuritas' || post.author === 'bursasekuritas'));

      if (isMatch) {
        hasChanges = true;
        return {
          ...post,
          ...(profile.username ? { author: profile.username } : {}),
          ...(profile.displayName ? { authorName: profile.displayName } : {}),
          ...(profile.avatarId ? { avatarId: profile.avatarId } : {}),
          ...(profile.photoUrl !== undefined ? { photoUrl: profile.photoUrl, avatar: profile.photoUrl || post.avatar } : {}),
          isVerified: isDewangga || post.isVerified || (profile.username?.toLowerCase() === 'brusasekuritas')
        };
      }
      return post;
    });

    if (hasChanges) {
      localStorage.setItem('garuda_local_posts', JSON.stringify(updatedPosts));
    }
  } catch (e) {
    // Non-fatal
  }
}

export function setLocalProfile(uid: string, profile: Partial<UserProfileData>): UserProfileData {
  const existing = getLocalProfile(uid) || {};
  const merged: UserProfileData = {
    ...existing,
    ...profile,
    updatedAt: Date.now()
  };

  try {
    localStorage.setItem(`${PROFILE_KEY_PREFIX}${uid}`, JSON.stringify(merged));
  } catch {
    // Ignore localStorage write quota errors
  }

  // Synchronize local posts cache immediately
  syncLocalPostsWithProfile(uid, merged);

  // Dispatch event so all open views immediately update
  try {
    window.dispatchEvent(
      new CustomEvent('garuda_profile_changed', {
        detail: { uid, profile: merged }
      })
    );
  } catch {
    // Ignore event dispatch errors
  }

  return merged;
}

/**
 * Saves user profile data locally first for guaranteed immediate UI responsiveness,
 * then attempts background sync to Firebase Realtime Database and synchronizes existing posts.
 */
export async function saveUserProfile(
  uid: string,
  profile: Partial<UserProfileData>
): Promise<UserProfileData> {
  const saved = setLocalProfile(uid, profile);

  // Background sync to Firebase if user is authenticated to Firebase
  if (auth.currentUser && (auth.currentUser.uid === uid || uid === 'dewanggamiliarder')) {
    try {
      const profileRef = ref(db, `users/${auth.currentUser.uid}/profileData`);
      await update(profileRef, {
        ...profile,
        updatedAt: serverTimestamp()
      }).catch(() => {
        // Handled silently if database rules or offline restrictions apply
      });

      // Background sync all posts authored by this user in RTDB
      const postsRef = ref(db, 'posts');
      const snap = await get(postsRef).catch(() => null);
      if (snap && snap.exists()) {
        const postsData = snap.val();
        const updates: Record<string, any> = {};
        const isDewangga = auth.currentUser.email?.toLowerCase().includes('dewanggamiliarder') || uid === 'dewanggamiliarder';

        for (const [key, val] of Object.entries<any>(postsData)) {
          const isMatch = val.authorUid === uid || 
                          val.authorUid === auth.currentUser.uid || 
                          (profile.username && val.author && val.author.toLowerCase() === profile.username.toLowerCase()) ||
                          (isDewangga && (val.author === 'dewanggamiliarder' || val.author === 'BrusaSekuritas'));

          if (isMatch) {
            if (profile.username) updates[`${key}/author`] = profile.username;
            if (profile.displayName) updates[`${key}/authorName`] = profile.displayName;
            if (profile.avatarId) updates[`${key}/avatarId`] = profile.avatarId;
            if (profile.photoUrl !== undefined) {
              updates[`${key}/photoUrl`] = profile.photoUrl;
              updates[`${key}/avatar`] = profile.photoUrl || null;
            }
            if (isDewangga || profile.username?.toLowerCase() === 'brusasekuritas') {
              updates[`${key}/isVerified`] = true;
            }
          }
        }
        if (Object.keys(updates).length > 0) {
          await update(ref(db, 'posts'), updates).catch(() => {});
        }
      }
    } catch {
      // Non-blocking background sync failure
    }
  }

  return saved;
}
