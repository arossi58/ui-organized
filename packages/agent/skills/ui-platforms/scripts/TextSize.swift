// The Mac never scales iOS text. These stand in for SwiftUI's text styles while pictures are drawn, at
// the sizes Apple publishes for the default setting and the largest one (HIG, Typography).
// A module's own names win over an imported one's, so the app's `.font(.body)` finds these unchanged.
import SwiftUI

enum TextSize {
    nonisolated(unsafe) static var largest = false

    static func points(_ style: Font.TextStyle) -> CGFloat {
        let (normal, largest): (CGFloat, CGFloat) = switch style {
        case .largeTitle: (34, 60)
        case .title: (28, 58)
        case .title2: (22, 56)
        case .title3: (20, 55)
        case .headline, .body: (17, 53)
        case .callout: (16, 51)
        case .subheadline: (15, 49)
        case .footnote: (13, 44)
        case .caption: (12, 43)
        case .caption2: (11, 40)
        default: (17, 53)
        }
        return Self.largest ? largest : normal
    }
}

extension Font {
    static func system(_ style: Font.TextStyle, design: Font.Design? = nil, weight: Font.Weight? = nil) -> Font {
        .system(size: TextSize.points(style), weight: weight ?? (style == .headline ? .semibold : .regular), design: design ?? .default)
    }
    static var largeTitle: Font { system(.largeTitle) }
    static var title: Font { system(.title) }
    static var title2: Font { system(.title2) }
    static var title3: Font { system(.title3) }
    static var headline: Font { system(.headline) }
    static var body: Font { system(.body) }
    static var callout: Font { system(.callout) }
    static var subheadline: Font { system(.subheadline) }
    static var footnote: Font { system(.footnote) }
    static var caption: Font { system(.caption) }
    static var caption2: Font { system(.caption2) }
}
