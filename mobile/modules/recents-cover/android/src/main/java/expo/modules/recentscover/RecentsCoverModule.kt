package expo.modules.recentscover

import android.app.Application
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class RecentsCoverModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("RecentsCover")

    OnCreate {
      (appContext.reactContext?.applicationContext as? Application)?.let(RecentsCover::watch)
    }

    // Without an open page there is nothing to set now: the next one that opens gets it by itself.
    AsyncFunction("setHidden") { hidden: Boolean ->
      RecentsCover.setHidden(hidden, appContext.currentActivity)
    }.runOnQueue(Queues.MAIN)
  }
}
