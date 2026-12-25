import { SharedAccountService } from "./shared-account-service";

const projectUrl = import.meta.env.VITE_SUPABASE_URL || "https://zrbmsziipzabnniqcpav.supabase.co";
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_yh7HLMlh_EtnTOxLjqE8ZA_h7n6xSpQ";

export const sharedAccountService = projectUrl && publishableKey
  ? new SharedAccountService({ projectUrl, publishableKey })
  : null;
