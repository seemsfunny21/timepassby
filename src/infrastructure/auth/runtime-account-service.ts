import { SharedAccountService } from "./shared-account-service";

const projectUrl = import.meta.env.VITE_SUPABASE_URL ?? "";
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "";

export const sharedAccountService = projectUrl && publishableKey
  ? new SharedAccountService({ projectUrl, publishableKey })
  : null;
