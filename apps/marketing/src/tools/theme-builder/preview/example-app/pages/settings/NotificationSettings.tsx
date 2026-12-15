import { useState } from "react";
import {
  Checkbox,
  CheckboxCardGroup,
  Divider,
  Fieldset,
  FieldsetLegend,
  Item,
  RadioGroup,
  Switch,
} from "@ui-organized/react";
import { SettingsSection } from "@ui-organized/react-blocks";
import { useAppIcon } from "../../icons";
import { ME } from "../../data";
import { SettingsPage } from "./SettingsPage";
import { useSettingsSave } from "./useSettingsSave";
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

const sameSet = (a: string[], b: string[]) => [...a].sort().join() === [...b].sort().join();

const INITIAL_CHANNELS = ["email", "push"];
const INITIAL_TOPICS = [
  "new-order",
  "failed-payment",
  "refund",
  "low-stock",
  "sold-out",
  "mention",
  "assigned",
];
const INITIAL_TIMING = { digest: "weekly", quietHours: true };

// ─── Sections ─────────────────────────────────────────────────────────────────
// Each section saves by itself, so a change to the topics is not held up by a
// channel that still needs choosing.

function ChannelsSection() {
  const icon = useAppIcon();
  const [saved, setSaved] = useState(INITIAL_CHANNELS);
  const [channels, setChannels] = useState(INITIAL_CHANNELS);
  const [error, setError] = useState<string | undefined>();

  const { status, save, reset } = useSettingsSave({
    dirty: !sameSet(channels, saved),
    changeKey: channels.join(),
    validate: () => {
      if (channels.length > 0) return true;
      setError("Choose at least one channel, or we can't reach you about failed payments.");
      return false;
    },
    commit: () => setSaved(channels),
  });

  return (
    <SettingsSection
      variant="card"
      layout="stacked"
      title="Channels"
      description="Where alerts reach you. Account and billing emails always go to your email, whatever you pick here."
      status={status}
      saveLabel="Save channels"
      onSettingsSave={save}
      resetLabel="Cancel"
      onSettingsReset={() => {
        setChannels(saved);
        setError(undefined);
        reset();
      }}
      statusMessages={{
        dirty: "You have unsaved changes.",
        saved: `Saved. Alerts go to ${saved.length === 1 ? "one channel" : `${saved.length} channels`}.`,
        error: "We couldn't save your channels. Try again.",
      }}
    >
      <CheckboxCardGroup
        className={styles.channels}
        label="Send my notifications by"
        columns={3}
        size="sm"
        value={channels}
        onValueChange={(next) => {
          setChannels(next);
          if (next.length) setError(undefined);
        }}
        error={error}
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
  );
}

function TopicsSection() {
  const [saved, setSaved] = useState(INITIAL_TOPICS);
  const [topics, setTopics] = useState(INITIAL_TOPICS);

  const { status, save, reset } = useSettingsSave({
    dirty: !sameSet(topics, saved),
    changeKey: topics.join(),
    commit: () => setSaved(topics),
  });

  const toggle = (id: string, on: boolean) =>
    setTopics((list) => (on ? [...list, id] : list.filter((t) => t !== id)));

  return (
    <SettingsSection
      variant="card"
      title="Topics"
      description="Pick the moments worth an interruption. Everything else waits for your summary."
      status={status}
      saveLabel="Save topics"
      onSettingsSave={save}
      resetLabel="Cancel"
      onSettingsReset={() => {
        setTopics(saved);
        reset();
      }}
      statusMessages={{
        dirty: "You have unsaved changes.",
        saved:
          saved.length === 0
            ? "Saved. You'll only hear from us about your account and billing."
            : `Saved. ${saved.length} ${saved.length === 1 ? "topic" : "topics"} can interrupt you.`,
        error: "We couldn't save your topics. Try again.",
      }}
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
                    checked={topics.includes(topic.id)}
                    onCheckedChange={(on) => toggle(topic.id, on)}
                  />
                ))}
              </div>
            </Fieldset>
          </div>
        ))}
      </div>
    </SettingsSection>
  );
}

function TimingSection() {
  const icon = useAppIcon();
  const [saved, setSaved] = useState(INITIAL_TIMING);
  const [timing, setTiming] = useState(INITIAL_TIMING);

  const { status, save, reset } = useSettingsSave({
    dirty: timing.digest !== saved.digest || timing.quietHours !== saved.quietHours,
    changeKey: `${timing.digest}:${timing.quietHours}`,
    commit: () => setSaved(timing),
  });

  return (
    <SettingsSection
      variant="card"
      title="Timing"
      description="When the summary arrives, and when to keep quiet."
      status={status}
      saveLabel="Save timing"
      onSettingsSave={save}
      resetLabel="Cancel"
      onSettingsReset={() => {
        setTiming(saved);
        reset();
      }}
      statusMessages={{
        dirty: "You have unsaved changes.",
        saved: "Saved. The new timing starts with your next summary.",
        error: "We couldn't save the timing. Try again.",
      }}
    >
      <RadioGroup
        label="Email summary"
        options={DIGESTS}
        value={timing.digest}
        onValueChange={(digest) => setTiming((t) => ({ ...t, digest }))}
      />
      <Divider />
      <Item
        variant="muted"
        icon={icon("moon")}
        title="Quiet hours"
        description={
          timing.quietHours
            ? "Push and SMS pause from 10 pm to 7 am Pacific Time. Email still arrives."
            : "Push and SMS can reach you at any hour."
        }
        actions={
          <Switch
            aria-label="Quiet hours"
            checked={timing.quietHours}
            onCheckedChange={(quietHours) => setTiming((t) => ({ ...t, quietHours }))}
          />
        }
      />
    </SettingsSection>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function NotificationSettings() {
  return (
    <SettingsPage
      title="Notifications"
      description="Choose what Mossway tells you about, and where."
    >
      <ChannelsSection />
      <TopicsSection />
      <TimingSection />
    </SettingsPage>
  );
}
