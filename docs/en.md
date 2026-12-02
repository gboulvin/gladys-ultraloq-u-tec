# Ultraloq (U-tec)

Control and monitor your Ultraloq smart locks through the U-tec cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Ultraloq (U-tec)** and click **Install**.
3. Wait for the container to start.

## Configuration

This integration uses the **U-tec cloud** (no local connection). You need an application on the U-tec developer portal.

1. Enter the **Client ID** and **Client secret** of your application and save.
2. Click **Connect** on the _U-tec account_ field and sign in with your U-tec account.
3. Open the **Discovery** tab: your locks appear, add them.

The _Refresh interval_ sets how often the locks are read (60 s minimum). The _Test the U-tec connection_ button checks the account.

Each lock has a **Lock** feature (locked / unlocked, controllable) and a **Battery** feature (%).

## Scenes and dashboards

**Triggers**: _Lock state changed_ (locked, unlocked or jammed, filterable by lock and state) and _Lock offline_. They are fired when a read sees a change, so after a delay of up to the refresh interval; commands sent from Gladys fire no trigger.

**Actions**: _Lock a door_, _Unlock a door_ and _Refresh the locks_.

**Widget** _Locks_: the state of every lock, a _Lock_ button per lock and a refresh button. Unlocking is not offered on the dashboard.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-ultraloq-u-tec/issues).
