// Draws SwiftUI views to pictures on a Mac, without a simulator. shots.sh compiles this with the app.
import SwiftUI
import UIKit

struct Shot {
    var name: String
    var size: CGSize
    var dark: Bool
    var largestText: Bool
    var view: AnyView

    @MainActor init(_ name: String, _ size: CGSize = .phone, dark: Bool = false, largestText: Bool = false, @ViewBuilder _ view: () -> some View) {
        (self.name, self.size, self.dark, self.largestText, self.view) = (name, size, dark, largestText, AnyView(view()))
    }

    /// The set worth looking at for any screen. `tall` is the height that shows all of it.
    @MainActor static func every(_ name: String, tall: CGFloat = 852, @ViewBuilder _ view: () -> some View) -> [Shot] {
        [Shot(name, .init(width: 393, height: tall), view),
         Shot("\(name)-dark", .init(width: 393, height: tall), dark: true, view),
         Shot("\(name)-small", .init(width: 320, height: tall * 1.15), view),
         Shot("\(name)-largest-text", .init(width: 393, height: tall * 2.5), largestText: true, view),
         Shot("\(name)-ipad", .pad, view)]
    }
}

extension CGSize {
    static let phone = CGSize(width: 393, height: 852)
    static let pad = CGSize(width: 1100, height: 800)
}

final class ShotsDelegate: NSObject, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        Task { @MainActor in
            for shot in await shots() {
                TextSize.largest = shot.largestText
                let window = UIWindow(frame: CGRect(origin: .zero, size: shot.size))
                window.traitOverrides.userInterfaceStyle = shot.dark ? .dark : .light
                window.traitOverrides.horizontalSizeClass = shot.size.width > 600 ? .regular : .compact
                let view = shot.largestText ? AnyView(shot.view.font(.body).dynamicTypeSize(.accessibility5)) : shot.view
                // Nothing here is a real scene, and a privacy cover hides whatever isn't active.
                window.rootViewController = UIHostingController(rootView: view.environment(\.scenePhase, .active))
                window.isHidden = false
                self.window = window
                try? await Task.sleep(for: .seconds(1.2))
                window.layoutIfNeeded()
                let format = UIGraphicsImageRendererFormat()
                format.scale = 1
                let image = UIGraphicsImageRenderer(size: shot.size, format: format).image { _ in
                    window.drawHierarchy(in: window.bounds, afterScreenUpdates: true)
                }
                let file = URL(filePath: CommandLine.arguments[1]).appending(path: "\(shot.name).png")
                do { try image.pngData()?.write(to: file); print(file.path) } catch { print("Couldn't save \(file.path): \(error)") }
                window.isHidden = true
            }
            exit(0)
        }
        return true
    }
}

@main struct ShotsMain {
    static func main() {
        UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(ShotsDelegate.self))
    }
}
