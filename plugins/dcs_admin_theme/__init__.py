"""
DCS Admin Theme: brings Data Cyber Shield branding to the CTFd Admin Panel.

CTFd's admin pages always use the built-in "admin" theme and ignore the
front-end theme and Theme Header, so the only supported way to restyle them
is a plugin that registers an admin stylesheet. This plugin does exactly that
(no database changes, no routes besides its static assets).

Install: copy this folder to CTFd/CTFd/plugins/dcs_admin_theme and restart CTFd.
"""
from CTFd.plugins import (
    register_admin_plugin_script,
    register_admin_plugin_stylesheet,
    register_plugin_assets_directory,
)

ASSETS = "/plugins/dcs_admin_theme/assets/"
# bump on every release so browsers fetch the new files instead of cached ones
VERSION = "1.4.0"


def load(app):
    register_plugin_assets_directory(app, base_path=ASSETS)
    v = "?v=" + VERSION
    register_admin_plugin_stylesheet(ASSETS + "dcs-admin.css" + v)
    # order matters: particles.js library, then the shared header script, then admin helpers
    register_admin_plugin_script(ASSETS + "vendor/particles.min.js" + v)
    register_admin_plugin_script(ASSETS + "dcs-particles.js" + v)
    register_admin_plugin_script(ASSETS + "dcs-admin.js" + v)
    # Statistics page only: readable charts (loads vendor/echarts.min.js on demand)
    register_admin_plugin_script(ASSETS + "dcs-stats.js" + v)
