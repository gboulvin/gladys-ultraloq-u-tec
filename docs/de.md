# Ultraloq (U-tec)

Steuern und überwachen Sie Ihre Ultraloq-Smart-Locks über die U-tec-Cloud.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Ultraloq (U-tec)** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Diese Integration nutzt die **U-tec-Cloud** (keine lokale Verbindung). Sie benötigen eine Anwendung im U-tec-Entwicklerportal.

1. Tragen Sie **Client-ID** und **Client-Secret** Ihrer Anwendung ein und speichern Sie.
2. Klicken Sie im Feld _U-tec-Konto_ auf **Verbinden** und melden Sie sich mit Ihrem U-tec-Konto an.
3. Öffnen Sie den Tab **Erkennung**: Ihre Schlösser erscheinen, fügen Sie sie hinzu.

Das _Aktualisierungsintervall_ legt fest, wie oft die Schlösser gelesen werden (mindestens 60 s). Die Schaltfläche _U-tec-Verbindung testen_ prüft das Konto.

Jedes Schloss hat eine Funktion **Schloss** (verriegelt / entriegelt, steuerbar) und eine Funktion **Batterie** (%).

## Szenen und Dashboards

**Auslöser**: _Schlossstatus geändert_ (verriegelt, entriegelt oder blockiert, filterbar nach Schloss und Status) und _Schloss offline_. Sie werden ausgelöst, wenn eine Abfrage eine Änderung feststellt, also mit einer Verzögerung bis zum Aktualisierungsintervall; von Gladys gesendete Befehle lösen nichts aus.

**Aktionen**: _Eine Tür verriegeln_, _Eine Tür entriegeln_ und _Schlösser aktualisieren_.

**Widget** _Schlösser_: der Status jedes Schlosses, eine Schaltfläche _Verriegeln_ pro Schloss und eine Aktualisieren-Schaltfläche. Entriegeln wird im Dashboard nicht angeboten.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-ultraloq-u-tec/issues).
