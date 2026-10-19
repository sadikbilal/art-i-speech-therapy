#!/usr/bin/env sh
# USB'ye bağlı Android cihazda uygulamanın 127.0.0.1:8000 isteğini PC'deki Docker'a yönlendirir.
set -e
adb reverse tcp:8000 tcp:8000
echo "OK: adb reverse tcp:8000 tcp:8000"
echo "Uygulama API adresi: http://127.0.0.1:8000"
