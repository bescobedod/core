import { PublicClientApplication } from "@azure/msal-browser";
import { msalConfig } from "@/authConfig";

export const authDisabled = process.env.NEXT_PUBLIC_AUTH_DISABLED === 'true';

export const msalInstance = authDisabled
  ? null
  : new PublicClientApplication(msalConfig);