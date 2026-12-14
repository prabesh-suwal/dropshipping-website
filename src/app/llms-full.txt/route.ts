import { llmsFullTxt } from "@/lib/seo/llms";

// Built once from the site content; no request-time data.
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsFullTxt(), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
