/**
 * An in-memory `figma` global: just the Variables API, plugin data and fonts
 * the import and export use, behaving as Figma does where it matters to them.
 *
 * - A new collection has one mode, "Mode 1".
 * - `addMode` copies the default mode's values into the new mode, and throws
 *   past `modeLimit`, as Figma does on a plan that allows fewer modes.
 * - `setValueForMode` throws for a mode the collection doesn't have.
 *
 * Never import `src/code.ts` beside this: it calls `showUI` as it loads.
 */

type Value = unknown;

export interface FakeMode {
  modeId: string;
  name: string;
}

export class FakeCollection {
  modes: FakeMode[];
  private data = new Map<string, string>();
  constructor(
    private readonly fake: FakeFigma,
    readonly id: string,
    public name: string,
  ) {
    this.modes = [{ modeId: fake.nextId("mode"), name: "Mode 1" }];
  }
  get defaultModeId(): string {
    return this.modes[0]!.modeId;
  }
  addMode(name: string): string {
    if (this.modes.length >= this.fake.modeLimit) {
      throw new Error(`in addMode: Limited to ${this.fake.modeLimit} modes only`);
    }
    const modeId = this.fake.nextId("mode");
    this.modes.push({ modeId, name });
    for (const v of this.fake.variables) {
      if (v.variableCollectionId === this.id)
        v.valuesByMode[modeId] = v.valuesByMode[this.defaultModeId];
    }
    return modeId;
  }
  renameMode(modeId: string, name: string): void {
    const mode = this.modes.find((m) => m.modeId === modeId);
    if (!mode) throw new Error(`in renameMode: no mode ${modeId}`);
    mode.name = name;
  }
  removeMode(modeId: string): void {
    this.modes = this.modes.filter((m) => m.modeId !== modeId);
    for (const v of this.fake.variables) {
      if (v.variableCollectionId === this.id) delete v.valuesByMode[modeId];
    }
  }
  getPluginData(key: string): string {
    return this.data.get(key) ?? "";
  }
  setPluginData(key: string, value: string): void {
    this.data.set(key, value);
  }
}

const INITIAL: Record<string, Value> = {
  COLOR: { r: 0, g: 0, b: 0, a: 1 },
  FLOAT: 0,
  STRING: "",
  BOOLEAN: false,
};

export class FakeVariable {
  valuesByMode: Record<string, Value> = {};
  scopes: string[] = ["ALL_SCOPES"];
  constructor(
    private readonly collection: FakeCollection,
    readonly id: string,
    public name: string,
    readonly resolvedType: string,
  ) {
    for (const m of collection.modes) this.valuesByMode[m.modeId] = INITIAL[resolvedType];
  }
  get variableCollectionId(): string {
    return this.collection.id;
  }
  setValueForMode(modeId: string, value: Value): void {
    if (!this.collection.modes.some((m) => m.modeId === modeId)) {
      throw new Error(`in setValueForMode: no mode ${modeId} in ${this.collection.name}`);
    }
    this.valuesByMode[modeId] = value;
  }
}

export class FakeFigma {
  collections: FakeCollection[] = [];
  variables: FakeVariable[] = [];
  private rootData = new Map<string, string>();
  private counter = 0;

  constructor(public modeLimit = Infinity) {}

  nextId(kind: string): string {
    return `${kind}:${++this.counter}`;
  }

  collection(name: string): FakeCollection | undefined {
    return this.collections.find((c) => c.name === name);
  }

  /** A collection's modes by name. */
  modeNames(name: string): string[] {
    return this.collection(name)?.modes.map((m) => m.name) ?? [];
  }

  /** A variable's value in the named mode of its collection. */
  value(collection: string, variable: string, mode: string): Value {
    const c = this.collection(collection);
    const v = this.variables.find((x) => x.variableCollectionId === c?.id && x.name === variable);
    const m = c?.modes.find((x) => x.name === mode);
    return v && m ? v.valuesByMode[m.modeId] : undefined;
  }

  readonly api = {
    variables: {
      getLocalVariableCollectionsAsync: async () => [...this.collections],
      getLocalVariablesAsync: async () => [...this.variables],
      createVariableCollection: (name: string) => {
        const c = new FakeCollection(this, this.nextId("collection"), name);
        this.collections.push(c);
        return c;
      },
      createVariable: (name: string, collection: FakeCollection, type: string) => {
        const v = new FakeVariable(collection, this.nextId("variable"), name, type);
        this.variables.push(v);
        return v;
      },
      createVariableAlias: (v: FakeVariable) => ({ type: "VARIABLE_ALIAS", id: v.id }),
    },
    root: {
      getPluginData: (key: string) => this.rootData.get(key) ?? "",
      setPluginData: (key: string, value: string) => void this.rootData.set(key, value),
    },
    listAvailableFontsAsync: async () => [] as unknown[],
    loadFontAsync: async () => undefined,
  };

  /** Make this the `figma` global. */
  install(): this {
    (globalThis as { figma?: unknown }).figma = this.api;
    return this;
  }
}
