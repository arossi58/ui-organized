import type { Meta, StoryObj } from "@storybook/react-vite";
import { Alert, Button, Kbd } from "@ui-organized/react";
import { Prose, Section } from "@ui-organized/react-blocks";

/** A drawn settings page, so the stories need no image file and render the same everywhere. */
const SETTINGS =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675"><rect width="1200" height="675" fill="#eceef1"/><rect x="0" y="0" width="240" height="675" fill="#dfe2e7"/><rect x="40" y="56" width="120" height="20" rx="6" fill="#b8bec8"/><rect x="40" y="132" width="160" height="14" rx="6" fill="#c6cbd3"/><rect x="40" y="172" width="140" height="14" rx="6" fill="#c6cbd3"/><rect x="304" y="56" width="280" height="28" rx="8" fill="#b8bec8"/><rect x="304" y="132" width="856" height="96" rx="16" fill="#ffffff"/><rect x="344" y="168" width="220" height="20" rx="6" fill="#b8bec8"/><rect x="900" y="160" width="220" height="36" rx="10" fill="#c6cbd3"/><rect x="304" y="252" width="856" height="96" rx="16" fill="#ffffff"/><rect x="344" y="288" width="180" height="20" rx="6" fill="#b8bec8"/><rect x="900" y="280" width="220" height="36" rx="10" fill="#c6cbd3"/><rect x="304" y="372" width="856" height="96" rx="16" fill="#ffffff"/><rect x="344" y="408" width="240" height="20" rx="6" fill="#b8bec8"/><rect x="1040" y="402" width="80" height="32" rx="16" fill="#8a93a1"/></svg>`,
  );

/** Every element Prose styles, as Markdown would write them. */
function Article() {
  return (
    <>
      <p>
        Release notes are read by people deciding whether to update. Lead with what changed for
        them, and keep the detail for the few who need it.
      </p>
      <h2>What to lead with</h2>
      <p>
        Start with the change a reader will notice first. If a setting moved, say where it went; if
        a default changed, say what it was. Link to <a href="#guide">the upgrade guide</a> for
        anything that takes more than a sentence.
      </p>
      <ul>
        <li>What changed, in the words a reader would use.</li>
        <li>Who it affects, and who can skip it.</li>
        <li>
          What to do about it, if anything:
          <ul>
            <li>change a setting,</li>
            <li>or run one command.</li>
          </ul>
        </li>
      </ul>
      <h3>Naming things</h3>
      <p>
        Call a setting by the label on the screen, such as <strong>Default view</strong>. Use its
        name in code, such as <code>defaultView</code>, only where the reader types it.
      </p>
      <h4>In a sentence</h4>
      <p>Say what a reader can do, not what the release contains.</p>
      <blockquote>
        <p>Write the note you would want to read on the morning you have to update.</p>
      </blockquote>
      <h2>Changing the default view</h2>
      <ol>
        <li>Open Settings.</li>
        <li>Choose Default view.</li>
        <li>Pick List or Board.</li>
      </ol>
      <pre>
        <code>{`settings set default-view list`}</code>
      </pre>
      <h3>What moved</h3>
      <table>
        <thead>
          <tr>
            <th>Setting</th>
            <th>Was</th>
            <th>Now</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Default view</td>
            <td>Board</td>
            <td>List</td>
          </tr>
          <tr>
            <td>Week starts on</td>
            <td>Sunday</td>
            <td>Your region's first day</td>
          </tr>
        </tbody>
      </table>
      <figure>
        <img
          src={SETTINGS}
          alt="The Settings page, three rows of options with Default view at the top"
          width={1200}
          height={675}
        />
        <figcaption>Default view now sits at the top of Settings.</figcaption>
      </figure>
      <hr />
      <p>
        Questions about this release? <a href="#contact">Write to us</a>.
      </p>
    </>
  );
}

const meta: Meta<typeof Prose> = {
  title: "Components/Blocks/Prose",
  component: Prose,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Type for rich text, such as an article's body from Markdown or a CMS: headings, paragraphs, lists, quotes, code, rules, tables and figures. It isn't a section: put it in one, ideally of width `sm`, so lines stay short enough to read. It styles only those elements as its direct children, so a component placed among them keeps its own look, and only links, code and images with no class of their own. `md` sets the text in body-medium and `lg` in body-large.",
      },
    },
  },
  argTypes: {
    size: { control: "inline-radio", options: ["md", "lg"] },
  },
};

export default meta;
type Story = StoryObj<typeof Prose>;

export const Inspect: Story = {
  tags: ["dev"],
  args: { size: "md" },
  render: (args) => (
    <Section width="sm">
      <Prose {...args}>
        <Article />
      </Prose>
    </Section>
  ),
};

/** Text in body-medium, in a Section of width `sm`. */
export const Default: Story = {
  render: () => (
    <Section width="sm">
      <Prose data-testid="prose-default">
        <Article />
      </Prose>
    </Section>
  ),
};

/** Text in body-large, for an article the page is about, rendered as an `<article>`. */
export const Large: Story = {
  render: () => (
    <Section width="sm">
      <Prose data-testid="prose-large" size="lg" render={<article />}>
        <Article />
      </Prose>
    </Section>
  ),
};

/** On an inverse band: the links, code, quote and rules take its colours. */
export const Inverse: Story = {
  render: () => (
    <Section width="sm" tone="inverse">
      <Prose data-testid="prose-inverse">
        <h2>Changing the default view</h2>
        <p>
          Open Settings and choose <strong>Default view</strong>, or set <code>defaultView</code> in
          your config. <a href="#guide">The upgrade guide</a> has the rest.
        </p>
        <blockquote>
          <p>Write the note you would want to read on the morning you have to update.</p>
        </blockquote>
        <ul>
          <li>List shows every item in one column.</li>
          <li>Board groups items by status.</li>
        </ul>
        <hr />
        <p>Both keep your filters.</p>
      </Prose>
    </Section>
  ),
};

/**
 * Components among the text keep their own look: a Kbd and a link Button in
 * a sentence (the Button `sm`, to match `md` text), and an Alert between
 * paragraphs, which gets the room Prose leaves around anything that isn't text.
 */
export const WithComponents: Story = {
  render: () => (
    <Section width="sm">
      <Prose data-testid="prose-components">
        <h2>Switching views</h2>
        <p>
          Press <Kbd keys={["mod", "k"]} platform="mac" /> and type the view's name, or{" "}
          <Button intent="link" size="sm" href="#views">
            pick one from the list
          </Button>
          .
        </p>
        <Alert variant="info" title="Your filters come with you">
          A view keeps the filters you had set in the last one.
        </Alert>
        <p>Each view remembers how you sorted it.</p>
      </Prose>
    </Section>
  ),
};
