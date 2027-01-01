"use client";

import dynamic from "next/dynamic";

/**
 * The chat widget is a floating launcher that nothing on the page waits for, so its code is fetched
 * after the page is interactive instead of travelling in the first bundle. `ssr: false` is allowed
 * here because this is a client component; the launcher appears a moment after load, in a fixed
 * corner, so it moves nothing on the page.
 */
const ChatWidget = dynamic(
  () => import("@/components/chat/chat-widget").then((m) => m.ChatWidget),
  { ssr: false },
);

export function ChatWidgetLazy(props: {
  assistantName: string;
  salesEmail: string | null;
  salesPhone: string | null;
}) {
  return <ChatWidget {...props} />;
}
