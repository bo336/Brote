# Proyectos de chicos (0156)

Una cuenta de chico puede mostrar un proyecto ambiental de su casa o su escuela.

1. **Contar** (`/proyectos/chicos/nuevo`): lugar (casa/escuela), tema, título, texto y foto opcional. El borrador queda en el teléfono.
2. **Aprobar**: la persona adulta mira la vista final, tilda tres revisiones y pone su clave de 4 números. La primera vez da el permiso (`chicos_permisos`: nombre, vínculo, versión, fecha).
3. **Revisar** (`/panel/chicos`): alguien del equipo publica o no, con motivo. Hasta ahí no lo ve nadie más.
4. **Galería** (`/proyectos/chicos`, y Acciones → Proyectos): sólo cuentas de chicos, sin autor, sin comentarios.

Reglas que no se negocian: todo pasa por RPCs (las tablas no tienen permisos), el bucket `chicos` es privado con rutas al azar, la foto se recodifica en el teléfono (si no se puede, no se manda), una denuncia esconde, borrar es inmediato, y ninguna IA toca este contenido.

Los archivos no se pueden borrar desde SQL (0068). Los borra el teléfono; lo que quede suelto lo borra `/panel/chicos` al abrirse.

**Límite conocido:** el permiso es una declaración de la persona adulta; no verificamos su identidad. Por eso el contenido sale sin datos personales y con revisión humana previa.
