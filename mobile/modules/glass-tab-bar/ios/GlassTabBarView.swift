import ExpoModulesCore
import UIKit

/// Apple's own tab bar, used on its own instead of inside a tab bar controller: the controller's shrink
/// keeps only one icon, so the app shrinks this one itself and every icon stays (decision 0062).
final class GlassTabBarView: ExpoView, UITabBarDelegate {
  let onSelect = EventDispatcher()
  var iconSize: CGFloat = 28

  private let tabBar = UITabBar()
  private var tabs: [GlassTab] = []
  private var signature: [String] = []
  private var selectedKey: String?
  private var pictures: [String: UIImage] = [:]
  private var badgeColor: UIColor?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    tabBar.delegate = self
    addSubview(tabBar)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    // Apple's bar picks its own height, with the home bar area, so it is the size of Apple's own menus.
    let height = min(tabBar.sizeThatFits(bounds.size).height, bounds.height)
    tabBar.frame = CGRect(x: 0, y: bounds.height - height, width: bounds.width, height: height)
    nameTabs()
  }

  /// The bar redraws its buttons when the chosen tab changes, so each tab's name is given again.
  private func nameTabs() {
    for (index, item) in (tabBar.items ?? []).enumerated() where tabs.indices.contains(index) {
      item.accessibilityLabel = tabs[index].label
      item.accessibilityIdentifier = tabs[index].key
    }
  }

  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    let hit = super.hitTest(point, with: event)
    // The empty room above the bar lets taps through to the page.
    return hit === self ? nil : hit
  }

  func setItems(_ items: [GlassTab]) {
    tabs = items
    let next = items.map {
      "\($0.key)|\($0.icon)|\($0.selectedIcon)|\($0.size ?? 0)|\($0.keepsOwnColour)"
    }
    // The menu sends its tabs on every render; rebuilding them would reload the pictures and reset the bar.
    if next != signature {
      signature = next
      tabBar.items = items.enumerated().map { index, item in makeTab(item, tag: index) }
      restoreSelection()
    }
    // A name and a number change in place, so a new count never rebuilds the bar.
    nameTabs()
    showBadges()
  }

  func setBadgeColor(_ color: UIColor?) {
    badgeColor = color
    showBadges()
  }

  /// The red numbers in the bell's colour; Apple's bar draws them, mirrored in Arabic.
  private func showBadges() {
    for (index, item) in (tabBar.items ?? []).enumerated() where tabs.indices.contains(index) {
      item.badgeColor = badgeColor
      if item.badgeValue != tabs[index].badge {
        item.badgeValue = tabs[index].badge
      }
    }
  }

  func setSelectedKey(_ key: String?) {
    selectedKey = key
    restoreSelection()
  }

  func setTint(_ color: UIColor?) {
    tabBar.tintColor = color
    tabBar.unselectedItemTintColor = color
  }

  func setRightToLeft(_ rightToLeft: Bool) {
    // The bar follows the phone's language unless told, and the app can be in Arabic on an English phone.
    tabBar.semanticContentAttribute = rightToLeft ? .forceRightToLeft : .forceLeftToRight
  }

  /// Shows the chosen tab again, after a tap on a tab that opens a page instead (Sign in).
  func restoreSelection() {
    guard let index = tabs.firstIndex(where: { $0.key == selectedKey }),
      let items = tabBar.items, index < items.count
    else { return }
    if tabBar.selectedItem !== items[index] {
      tabBar.selectedItem = items[index]
    }
    nameTabs()
  }

  func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
    guard tabs.indices.contains(item.tag) else { return }
    nameTabs()
    onSelect(["key": tabs[item.tag].key])
  }

  private func makeTab(_ item: GlassTab, tag: Int) -> UITabBarItem {
    let tab = UITabBarItem(title: nil, image: nil, tag: tag)
    tab.accessibilityLabel = item.label
    let side = item.size.map { CGFloat($0) } ?? iconSize
    // The bar tints a picture unless told to keep it as drawn: the trainers' + has its own colours.
    let mode: UIImage.RenderingMode = item.keepsOwnColour ? .alwaysOriginal : .alwaysTemplate
    loadPicture(item.icon, side: side, mode: mode) { [weak tab] picture in tab?.image = picture }
    loadPicture(item.selectedIcon, side: side, mode: mode) { [weak tab] picture in
      tab?.selectedImage = picture
    }
    return tab
  }

  /// Loads a tab picture from the app's bundle (or the dev server while developing), at the size given.
  private func loadPicture(
    _ uri: String, side: CGFloat, mode: UIImage.RenderingMode,
    apply: @escaping (UIImage) -> Void
  ) {
    // One picture can be asked for in two ways, so each way is kept apart.
    let name = "\(uri)|\(side)|\(mode.rawValue)"
    if let cached = pictures[name] {
      apply(cached)
      return
    }
    guard let url = URL(string: uri) else { return }
    URLSession.shared.dataTask(with: url) { [weak self] data, _, _ in
      guard let data, let cgImage = UIImage(data: data)?.cgImage else { return }
      let picture = UIImage(
        cgImage: cgImage, scale: CGFloat(cgImage.width) / side, orientation: .up
      ).withRenderingMode(mode)
      DispatchQueue.main.async {
        self?.pictures[name] = picture
        apply(picture)
      }
    }.resume()
  }
}
