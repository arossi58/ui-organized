import { useState } from "react";
import {
  Button,
  Checkbox,
  CheckboxCardGroup,
  Divider,
  Fieldset,
  FieldsetLegend,
  Item,
  RadioGroup,
  Switch,
  useToastManager,
} from "@ui-organized/react";
import { useAppIcon } from "../../icons";
import { ME } from "../../data";
import { SettingsPage, SettingsSection } from "./SettingsSection";
import shared from "./settings.module.css";
import styles from "./NotificationSettings.module.css";

// ─── Data ─────────────────────────────────────────────────────────────────────

const TOPIC_GROUPS = [
  {
    legend: "Orders",
    topics: [
      { id: "new-order", label: "New orders" },
      { id: "failed-payment", label: "Payments that fail" },
      { id: "refund", label: "Refunds and returns" },
      { id: "late", label: "Orders still unfulfilled after 2 days" },
    ],
  },
  {
    legend: "Products",
    topics: [
      { id: "low-stock", label: "Stock running low, under 20 left" },
      { id: "sold-out", label: "A product sells out" },
      { id: "review", label: "Reviews of 3 stars or fewer" },
    ],
  },
  {
    legend: "Team",
    topics: [
      { id: "mention", label: "Someone mentions me in a note" },
      { id: "assigned", label: "A support ticket is assigned to me" },
      { id: "joined", label: "A teammate joins the workspace" },
    ],
  },
];

const DIGESTS = [
  { value: "daily", label: "Daily, at 8 am" },
  { value: "weekly", label: "Weekly, on Monday mornings" },
  { value: "off", label: "Don't send a summary" },
];

interface Prefs {
  channels: string[];
  topics: string[];
  digest: string;
  quietHours: boolean;
}

const INITIAL: Prefs = {
  channels: ["email", "push"],
  topics: ["new-order", "failed-payment", "refund", "low-stock", "sold-out", "mention", "assigned"],
  digest: "weekly",
  quietHours: true,
};

const same = (a: Prefs, b: Prefs) =>
  a.digest === b.digest &&
  a.quietHours === b.quietHours &&
  [...a.channels].sort().join() === [...b.channels].sort().join() &&
  [...a.topics].sort().join() === [...b.topics].sort().join();

// ─── Page ─────────────────────────────────────────────────────────────────────

export function NotificationSettings() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const [saved, setSaved] = useState(INITIAL);
  const [prefs, setPrefs] = useState(INITIAL);
  const [channelError, setChannelError] = useState<string | undefined>();
  const dirty = !same(prefs, saved);

  const toggleTopic = (id: string, on: boolean) =>
    setPrefs((p) => ({ ...p, topics: on ? [...p.topics, id] : p.topics.filter((t) => t !== id) }));

  const save = () => {
    if (prefs.channels.length === 0) {
      setChannelError("Choose at least one channel, or we can't reach you about failed payments.");
      return;
    }
    setSaved(prefs);
    toast.add({
      title: "Notification settings saved",
      description:
        prefs.topics.length === 0
          ? "You'll only hear from us about your account and billing."
          : `${prefs.topics.length} ${prefs.topics.length === 1 ? "topic" : "topics"}, by ${prefs.channels.length === 1 ? "one channel" : `${prefs.channels.length} channels`}.`,
      type: "success",
    });
  };

  return (
    <SettingsPage
      title="Notifications"
      description="Choose what Mossway tells you about, and where."
    >
      <SettingsSection
        title="Channels"
        description="Where alerts reach you. Account and billing emails always go to your email, whatever you pick here."
      >
        <CheckboxCardGroup
          className={styles.channels}
          label="Send my notifications by"
          columns={3}
          size="sm"
          value={prefs.channels}
          onValueChange={(channels) => {
            setPrefs((p) => ({ ...p, channels }));
            if (channels.length) setChannelError(undefined);
          }}
          error={channelError}
          options={[
            { value: "email", label: "Email", description: ME.email, icon: icon("mail") },
            {
              value: "push",
              label: "Push",
              description: "Mossway for iPhone",
              icon: icon("smartphone"),
            },
            { value: "sms", label: "SMS", description: "+1 (503) 555-0148", icon: icon("chat") },
          ]}
        />
      </SettingsSection>

      <SettingsSection
        title="Topics"
        description="Pick the moments worth an interruption. Everything else waits for your summary."
      >
        <div className={styles.topics}>
          {TOPIC_GROUPS.map((group, i) => (
            <div key={group.legend} className={shared.stack}>
              {i > 0 && <Divider />}
              <Fieldset className={styles.fieldset}>
                <FieldsetLegend>{group.legend}</FieldsetLegend>
                <div className={styles.checks}>
                  {group.topics.map((topic) => (
                    <Checkbox
                      key={topic.id}
                      label={topic.label}
                      checked={prefs.topics.includes(topic.id)}
                      onCheckedChange={(on) => toggleTopic(topic.id, on)}
                    />
                  ))}
                </div>
              </Fieldset>
            </div>
          ))}
        </div>
      </SettingsSection>

      <SettingsSection
        title="Timing"
        description="When the summary arrives, and when to keep quiet."
      >
        <RadioGroup
          label="Email summary"
          options={DIGESTS}
          value={prefs.digest}
          onValueChange={(digest) => setPrefs((p) => ({ ...p, digest }))}
        />
        <Divider />
        <Item
          variant="muted"
          icon={icon("moon")}
          title="Quiet hours"
          description={
            prefs.quietHours
              ? "Push and SMS pause from 10 pm to 7 am Pacific Time. Email still arrives."
              : "Push and SMS can reach you at any hour."
          }
          actions={
            <Switch
              aria-label="Quiet hours"
              checked={prefs.quietHours}
              onCheckedChange={(quietHours) => setPrefs((p) => ({ ...p, quietHours }))}
            />
          }
        />
      </SettingsSection>

      <div className={shared.pageActions}>
        {dirty && <p className={shared.footerNote}>You have unsaved changes.</p>}
        <Button
          intent="secondary"
          disabled={!dirty}
          onClick={() => {
            setPrefs(saved);
            setChannelError(undefined);
          }}
        >
          Discard changes
        </Button>
        <Button onClick={save}>Save settings</Button>
      </div>
    </SettingsPage>
  );
}
