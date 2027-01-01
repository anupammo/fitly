# Health Connect ships its own consumer rules.
# androidbrowserhelper enables and starts some of its activities by class name
# (ManageDataLauncherActivity, WebViewFallbackActivity...). Renaming them crashes the
# app on launch ("Component class j2.e does not exist"), so keep the library's names.
-keep class com.google.androidbrowserhelper.** { *; }
-keepnames class androidx.browser.** { *; }
