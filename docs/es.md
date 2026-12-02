# Ultraloq (U-tec)

Controle y supervise sus cerraduras inteligentes Ultraloq a través de la nube de U-tec.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Ultraloq (U-tec)** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor.

## Configuración

Esta integración usa la **nube de U-tec** (sin conexión local). Necesita una aplicación en el portal de desarrolladores de U-tec.

1. Introduzca el **ID de cliente** y el **secreto de cliente** de su aplicación y guarde.
2. Haga clic en **Conectar** en el campo _Cuenta U-tec_ e inicie sesión con su cuenta U-tec.
3. Abra la pestaña **Descubrimiento**: aparecen sus cerraduras, añádalas.

El _intervalo de actualización_ define la frecuencia de lectura de las cerraduras (mínimo 60 s). El botón _Probar la conexión con U-tec_ comprueba la cuenta.

Cada cerradura tiene una función **Cerradura** (cerrada / abierta, controlable) y una función **Batería** (%).

## Escenas y paneles

**Disparadores**: _Estado de la cerradura cambiado_ (cerrada, abierta o atascada, filtrable por cerradura y estado) y _Cerradura sin conexión_. Se disparan cuando una lectura detecta un cambio, es decir con un retraso de hasta el intervalo de actualización; los comandos enviados desde Gladys no disparan nada.

**Acciones**: _Cerrar una puerta_, _Abrir una puerta_ y _Actualizar las cerraduras_.

**Widget** _Cerraduras_: el estado de cada cerradura, un botón _Cerrar_ por cerradura y un botón de actualización. Abrir no se ofrece en el panel.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-ultraloq-u-tec/issues).
