package expo.modules.recentscover

import android.app.Activity
import android.app.ActivityManager.TaskDescription
import android.app.Application
import android.os.Build
import android.os.Bundle
import android.view.WindowManager.LayoutParams.FLAG_SECURE
import androidx.annotation.RequiresApi

/**
 * Keeps the app's pages out of Android's recent-apps screen while `hidden` is true.
 * One for as long as the app runs, because a language change reloads the module but not the pages.
 */
internal object RecentsCover : Application.ActivityLifecycleCallbacks {
  private var watching = false
  private var hidden = false

  /** Watches every window of the app, because the full-screen video is one of its own. */
  @Synchronized
  fun watch(app: Application) {
    if (watching) return
    watching = true
    app.registerActivityLifecycleCallbacks(this)
  }

  fun setHidden(next: Boolean, open: Activity?) {
    hidden = next
    open?.let(::turnPictureOnOrOff)
  }

  /** Android 13 and newer: only the recent-apps picture goes, a person's own screenshots still work. */
  private fun turnPictureOnOrOff(activity: Activity) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      activity.setRecentsScreenshotEnabled(!hidden)
      colourEmptyPage(activity)
    }
  }

  /** Android paints the empty page in this colour, and shows it for a moment when a member comes back. */
  @RequiresApi(Build.VERSION_CODES.TIRAMISU)
  private fun colourEmptyPage(activity: Activity) {
    val colour = activity.getColor(R.color.recents_cover_background)
    // Without the bar colours the card keeps a pale strip on top, which shows in dark mode.
    val page = TaskDescription.Builder().setPrimaryColor(colour).setBackgroundColor(colour)
    activity.setTaskDescription(
      page.setStatusBarColor(colour).setNavigationBarColor(colour).build(),
    )
  }

  override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) =
    turnPictureOnOrOff(activity)

  /** Older Android blocks every screenshot or none, so it is blocked only while the app is left. */
  override fun onActivityPaused(activity: Activity) {
    // Dark mode can change while the app is open, so the colour is set again before the picture.
    turnPictureOnOrOff(activity)
    if (isOlderThan13() && hidden) activity.window.addFlags(FLAG_SECURE)
  }

  override fun onActivityResumed(activity: Activity) {
    if (isOlderThan13()) activity.window.clearFlags(FLAG_SECURE)
    turnPictureOnOrOff(activity)
  }

  private fun isOlderThan13() = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU

  override fun onActivityStarted(activity: Activity) = Unit

  override fun onActivityStopped(activity: Activity) = Unit

  override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit

  override fun onActivityDestroyed(activity: Activity) = Unit
}
