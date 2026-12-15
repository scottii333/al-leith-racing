Pod::Spec.new do |s|
  s.name           = 'GlassTabBar'
  s.version        = '1.0.0'
  s.summary        = "Apple's own tab bar on its own, for Al Leith Racing's public menu"
  s.description    = "Apple's tab bar outside a tab bar controller, so the app can shrink it while every icon stays."
  s.author         = 'Al Leith Racing'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
