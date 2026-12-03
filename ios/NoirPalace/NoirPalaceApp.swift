import SwiftUI
import WebKit

@main
struct NoirPalaceApp: App {
    var body: some Scene {
        WindowGroup {
            CasinoView()
                .preferredColorScheme(.dark)
                .background(Color(red: 0.06, green: 0.055, blue: 0.09))
        }
    }
}

struct CasinoView: UIViewRepresentable {
    func makeCoordinator() -> SaveHandler { SaveHandler() }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        let scripts = configuration.userContentController
        scripts.add(context.coordinator, name: "saveBankroll")
        if let saved = UserDefaults.standard.string(forKey: SaveHandler.key),
           let data = try? JSONEncoder().encode(saved),
           let quoted = String(data: data, encoding: .utf8) {
            scripts.addUserScript(WKUserScript(
                source: "window.noirSavedGame = " + quoted,
                injectionTime: .atDocumentStart, forMainFrameOnly: true
            ))
        }
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.isOpaque = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        guard let page = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Web") else {
            view.loadHTMLString("<p>The casino resources could not be loaded.</p>", baseURL: nil)
            return view
        }
        view.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}

    static func dismantleUIView(_ view: WKWebView, coordinator: SaveHandler) {
        view.configuration.userContentController.removeScriptMessageHandler(forName: "saveBankroll")
    }
}

final class SaveHandler: NSObject, WKScriptMessageHandler {
    static let key = "noir-palace-v1"

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let text = message.body as? String,
              text.utf8.count < 1_000_000 else { return }
        UserDefaults.standard.set(text, forKey: Self.key)
    }
}
