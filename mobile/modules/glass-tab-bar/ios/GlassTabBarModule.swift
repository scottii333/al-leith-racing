import ExpoModulesCore

/// One tab: its name for screen readers and the two pictures (outline, and solid when chosen).
struct GlassTab: Record {
  @Field var key: String = ""
  @Field var label: String = ""
  @Field var icon: String = ""
  @Field var selectedIcon: String = ""
  /// The picture's size in points; without it the bar's usual size is used.
  @Field var size: Double?
  /// A ready-coloured picture (the trainers' +) is shown as drawn instead of tinted.
  @Field var keepsOwnColour: Bool = false
  /// The red number on the tab (the Updates tab's new updates); nothing hides it.
  @Field var badge: String?
}

public class GlassTabBarModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GlassTabBar")

    View(GlassTabBarView.self) {
      Events("onSelect")

      Prop("items") { (view: GlassTabBarView, items: [GlassTab]) in
        view.setItems(items)
      }
      Prop("selectedKey") { (view: GlassTabBarView, key: String?) in
        view.setSelectedKey(key)
      }
      Prop("iconSize") { (view: GlassTabBarView, size: Double) in
        view.iconSize = CGFloat(size)
      }
      Prop("tint") { (view: GlassTabBarView, color: UIColor?) in
        view.setTint(color)
      }
      Prop("badgeColor") { (view: GlassTabBarView, color: UIColor?) in
        view.setBadgeColor(color)
      }
      Prop("rightToLeft") { (view: GlassTabBarView, rightToLeft: Bool) in
        view.setRightToLeft(rightToLeft)
      }

      AsyncFunction("restoreSelection") { (view: GlassTabBarView) in
        view.restoreSelection()
      }.runOnQueue(.main)
    }
  }
}
