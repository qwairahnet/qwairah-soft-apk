[app]

# (str) Title of your application
title = قويـره سوفت

# (str) Package name
package.name = qwairahsoft

# (str) Package domain (needed for android/ios packaging)
package.domain = org.qwairahnet

# (str) Source code where the main.py live
source.dir = .

# (list) Source files to include (let empty to include all the files)
source.include_exts = py,png,jpg,kv,atlas,html,css,js,json,db

# (str) Application versioning (method 1)
version = 1.0.0

# (list) Application requirements
# comma separated e.g. requirements = sqlite3,kivy
requirements = python3,flask,werkzeug,jinja2,click,itsdangerous,kivy,sqlite3,openssl,certifi,urllib3,chardet,idna,pyjnius,android

# (str) Presplash of the application
#presplash.filename = %(source.dir)s/static/logo.png

# (str) Icon of the application
icon.filename = %(source.dir)s/icon.png

# (list) Supported orientations (landscape, portrait, all)
orientation = portrait

# (bool) Indicate if the application should be fullscreen or not
fullscreen = 0

# (list) Permissions
android.permissions = INTERNET,ACCESS_NETWORK_STATE,READ_EXTERNAL_STORAGE,WRITE_EXTERNAL_STORAGE,CAMERA,READ_CONTACTS

# (int) Target Android API, should be as high as possible.
android.api = 33
android.build_tools_version = 33.0.2

# (int) Minimum API your APK will support.
android.minapi = 24

# (bool) Indicate whether the game should be compiled using SDK
android.accept_sdk_license = True

# (str) Android logcat filters to use
android.logcat_filters = *:S python:D

[buildozer]

# (int) Log level (0 = error only, 1 = info, 2 = debug (with command output))
log_level = 2

# (int) Display warning if buildozer is run as root (0 = no, 1 = yes)
warn_on_root = 1

android.ndk = 25c
