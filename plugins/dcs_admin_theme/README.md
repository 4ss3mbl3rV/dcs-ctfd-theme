# dcs_admin_theme: DCS branding for the CTFd Admin Panel

CTFd's Admin Panel always uses its built-in Bootstrap 4 "admin" theme and ignores the front-end theme and Theme Header. This plugin registers an admin stylesheet and a small script, so the admin pages match the `dcs-shield` front-end theme: fonts, light glass navbar with an unfolding hover underline, blue page headers, buttons, forms, tables and modals.

Install: copy this folder to `CTFd/CTFd/plugins/dcs_admin_theme` (or bind-mount it there in Docker) and restart CTFd. There are no settings and no database changes. To remove it, delete the folder and restart.
