import { GithubAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { auth } from '../../firebase';

export interface GitGlowConnectedUser {
  uid: string;
  githubUsername: string;
  displayName: string | null;
  avatarUrl: string | null;
  accessToken: string;
  connectedAt: string;
}

const STORAGE_KEY = 'gitglow_connected_github_session';

/**
 * Configure GithubAuthProvider with public-only repository permissions needed
 * for GitGlow badge missions (public sandbox repo, issues, PRs, discussions).
 * Never requests private repository access.
 */
export const gitglowGithubProvider = new GithubAuthProvider();
gitglowGithubProvider.addScope('public_repo');
gitglowGithubProvider.addScope('read:user');
// Removed allow_signup parameter to ensure clean standard OAuth flow

/**
 * Connect GitHub account specifically for GitGlow missions.
 * Returns null if the user intentionally closed/cancelled the OAuth popup.
 */
export async function connectGitHubForGitGlow(): Promise<GitGlowConnectedUser | null> {
  try {
    const result = await signInWithPopup(auth, gitglowGithubProvider);
    const credential = GithubAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken;

    console.log('[GitGlow Auth] Auth success, credential:', credential, 'user:', result.user);

    // If credential token isn't directly on credential, check tokenResponse
    const finalToken = accessToken || (result as any)._tokenResponse?.oauthAccessToken;

    if (!finalToken) {
      throw new Error('Failed to retrieve GitHub access token from authentication.');
    }

    const additionalInfo = (result as any)._tokenResponse || {};
    const githubUsername =
      additionalInfo.screenName ||
      (result.user as any).reloadUserInfo?.screenName ||
      result.user.displayName ||
      result.user.email?.split('@')[0] ||
      'guchchi';

    const connectedUser: GitGlowConnectedUser = {
      uid: result.user.uid,
      githubUsername,
      displayName: result.user.displayName,
      avatarUrl: result.user.photoURL,
      accessToken: finalToken,
      connectedAt: new Date().toISOString(),
    };

    // Save session in local storage for session persistence
    saveGitGlowSession(connectedUser);

    return connectedUser;
  } catch (error: any) {
    if (
      error?.code === 'auth/popup-closed-by-user' ||
      error?.code === 'auth/cancelled-popup-request'
    ) {
      return null;
    }
    console.error('GitGlow GitHub Connect Error:', error);
    if (error?.code === 'auth/popup-blocked') {
      throw new Error('Your browser blocked the GitHub sign-in popup. Please allow popups for this site and try again.');
    }
    throw new Error(error?.message || 'Failed to connect with GitHub.');
  }
}

/**
 * Persist connected GitHub session to localStorage
 */
export function saveGitGlowSession(user: GitGlowConnectedUser | null): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return;
  }
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch (e) {
    console.warn('LocalStorage save failed:', e);
  }
}

/**
 * Retrieve active connected GitHub session
 */
export function getSavedGitGlowSession(): GitGlowConnectedUser | null {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return null;
  }
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (e) {
    console.warn('Failed to parse saved GitGlow session:', e);
  }
  return null;
}

/**
 * Disconnect GitHub session from GitGlow
 */
export async function disconnectGitGlowSession(): Promise<void> {
  try {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
    await signOut(auth);
  } catch (e) {
    console.warn('Signout warning:', e);
  }
}

