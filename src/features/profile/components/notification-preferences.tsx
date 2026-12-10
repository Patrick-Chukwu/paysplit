"use client";

import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNotificationPreferences, useUpdateNotificationPreference } from "../hooks";
import type { NotificationChannel, NotificationPreferences } from "../schemas";
import { SettingsPanel } from "./settings-panel";

const CHANNELS: ReadonlyArray<{ id: NotificationChannel; label: string; noun: string }> = [
  { id: "push", label: "Push notifications", noun: "push notifications" },
  { id: "sms", label: "SMS alerts", noun: "SMS alerts" },
  { id: "email", label: "Email notifications", noun: "emails" },
];

function ChannelSwitches({ data, channel }: { data: NotificationPreferences; channel: (typeof CHANNELS)[number] }) {
  const update = useUpdateNotificationPreference();
  const delivered = data.deliveredChannels.includes(channel.id);
  const noteId = `preferences-${channel.id}-note`;

  return (
    <div className="flex flex-col gap-3">
      {delivered ? null : (
        <p id={noteId} className="rounded-xl bg-muted p-3 text-sm text-foreground">
          PaySplit does not send {channel.noun} yet. Your choices are saved and will apply once it does.
        </p>
      )}
      <ul className="flex flex-col">
        {Object.entries(data.topics).map(([topic, description]) => {
          const id = `preference-${channel.id}-${topic}`;
          const checked = data.preferences[channel.id][topic] ?? false;
          return (
            <li key={topic} className="flex min-h-12 items-center justify-between gap-4 border-b border-border py-2 last:border-b-0">
              <Label htmlFor={id} className="text-sm leading-snug font-normal text-foreground">
                {description}
              </Label>
              <Switch
                id={id}
                checked={checked}
                aria-describedby={delivered ? undefined : noteId}
                onCheckedChange={(enabled) =>
                  update.mutate(
                    { channel: channel.id, topic, enabled },
                    { onError: () => toast.error("We could not save that change. Please try again.") },
                  )
                }
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Settings: a switch per channel and topic. Each change saves on its own. */
export function NotificationPreferencesSection() {
  const preferences = useNotificationPreferences();
  return (
    <SettingsPanel id="notification-preferences-title" title="Notifications" description="Choose what we tell you about, and how. Changes save as you go.">
      <QueryState
        query={preferences}
        loading={
          <div className="flex flex-col gap-3">
            <Skeleton className="h-9 w-80 max-w-full" />
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-10 w-full" />
            ))}
          </div>
        }
        errorMessage="We could not load your notification preferences."
      >
        {(data) => (
          <Tabs defaultValue="push" className="gap-4">
            <TabsList className="h-auto flex-wrap">
              {CHANNELS.map((channel) => (
                <TabsTrigger key={channel.id} value={channel.id} className="min-h-8 px-3">
                  {channel.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {CHANNELS.map((channel) => (
              <TabsContent key={channel.id} value={channel.id}>
                <ChannelSwitches data={data} channel={channel} />
              </TabsContent>
            ))}
          </Tabs>
        )}
      </QueryState>
    </SettingsPanel>
  );
}
