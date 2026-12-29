import { describe, expect, it } from "vitest";
import { buildProfile, formatProfile } from "../src/scan/profile.js";
import { project } from "./helpers.js";

const lines = (files: Record<string, string | object>): string => formatProfile(buildProfile(project(files)));
const color = (...appearances: string[]): object => ({ colors: [{ idiom: "universal" }, ...appearances.map((value) => ({ appearances: [{ appearance: "luminosity", value }] }))] });

describe("the profile of a native app", () => {
  it("names the framework, the targets, the guidelines and colours with no dark version", () => {
    const text = lines({
      "App.xcodeproj/project.pbxproj": "IPHONEOS_DEPLOYMENT_TARGET = 17.0;\nIPHONEOS_DEPLOYMENT_TARGET = 17.0;\nTARGETED_DEVICE_FAMILY = 1;",
      "App/Views.swift": "import SwiftUI\nstruct RoundButton<L: View>: View {}\nstruct Orders: View { var body: some View { RoundButton { } } }\nstruct Orders_Previews: PreviewProvider {}\nstruct Order: Codable {}",
      "App/Assets.xcassets/Ink.colorset/Contents.json": color("dark"),
      "App/Assets.xcassets/Paper.colorset/Contents.json": color(),
    });
    expect(text).toContain("Framework:  SwiftUI\n");
    expect(text).toContain("Targets:    iOS 17.0 and up, iPhone only\n");
    expect(text).toMatch(/Guidelines: Apple's Human Interface Guidelines \(guide ios <topic>\)\./);
    expect(text).toContain("Colours:    2 in the asset catalogue, 1 with no dark version: Paper");
    expect(text).toContain("Components: 2 local: most used RoundButton, Orders");
  });
  it("tells which Material a Compose app is on", () => {
    const files = (imports: string): Record<string, string> => ({ "app/build.gradle.kts": "defaultConfig {\n minSdk = 26\n targetSdk = 36\n}", "app/A.kt": `${imports}\n@Composable\nfun Orders() {}\n@Preview @Composable private fun OrdersPreview() {}` });
    const m3 = lines(files("import androidx.compose.material3.Text\nimport androidx.compose.material.icons.Icons"));
    expect(m3).toContain("Framework:  Compose with Material 3\nTargets:    Android target 36, minimum 26\nGuidelines: Material Design 3");
    expect(m3).toContain("Components: 1 local: most used Orders");
    expect(lines(files("import androidx.compose.material.Text"))).toContain("Compose with Material 2, which is deprecated");
  });
  it("gives a cross-platform app both sets, and a website neither", () => {
    expect(lines({ "package.json": { dependencies: { "react-native": "0.80" } } })).toMatch(/Human Interface Guidelines.*Material Design 3/);
    expect(lines({ "package.json": { dependencies: { react: "19" } }, "a.css": "a{}" })).not.toContain("Guidelines:");
  });
});
