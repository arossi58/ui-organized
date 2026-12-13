import { Component } from "@angular/core";
import { UioContainer, UioGrid, UioSection } from "@ui-organized/angular-blocks";

/**
 * The blocks as a consumer writes them: an inverse Section holding a heading
 * and a Grid, then a bare Container between sections. The smoke gate renders
 * the production build and checks the classes, `data-tone` and the styles.
 */
@Component({
  selector: "app-root",
  standalone: true,
  imports: [UioSection, UioContainer, UioGrid],
  template: `
    <section uioSection tone="inverse">
      <h2>Blocks smoke</h2>
      <div uioGrid>
        <div>First cell</div>
        <div>Second cell</div>
        <div>Third cell</div>
      </div>
    </section>
    <div uioContainer>
      <p>Content in a bare container.</p>
    </div>
  `,
})
export class App {}
