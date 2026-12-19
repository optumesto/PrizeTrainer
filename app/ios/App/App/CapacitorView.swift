import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        RdyDeckViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// The RdyDeck view: Capacitor's web view with iPhone touches I want.
/// Swiping from the left edge goes back a page (guides, rules and other pages open in the app),
/// and a long press on a link no longer opens a web preview.
class RdyDeckViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        webView?.allowsBackForwardNavigationGestures = true
        webView?.allowsLinkPreview = false
        webView?.scrollView.bounces = false
    }
}
