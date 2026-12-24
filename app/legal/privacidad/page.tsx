import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { LegalTitle, Section, Bullets, PlainSummary } from '@/components/legal/LegalDoc';

// The root layout already appends "· Brote" via its title template.
export const metadata: Metadata = {
  title: 'Política de Privacidad',
  description: `Cómo ${BRAND.name} trata tus datos personales.`,
};

const UPDATED = '23 de diciembre de 2026';

export default function PrivacidadPage() {
  return (
    <article>
      <LegalTitle
        title="Política de Privacidad"
        updated={UPDATED}
        intro={`Esta Política explica qué datos personales recopila ${BRAND.name}, con qué finalidad, con quiénes se comparten y qué derechos podés ejercer sobre ellos. Se rige por la Ley 25.326 de Protección de los Datos Personales de la República Argentina.`}
      />

      <PlainSummary>
        <p>
          Guardamos lo mínimo: tu correo, tu perfil y las acciones que registrás. No vendemos tus datos a nadie.
        </p>
        <p>
          Si tenés cuenta infantil, no mostramos publicidad ni hacemos ningún tipo de perfilado publicitario, y una
          persona adulta autoriza la cuenta. Ningún dato de una persona menor de 18 años se envía a servicios de
          inteligencia artificial. Podés pedir una copia de tus datos o borrar tu cuenta cuando quieras.
        </p>
      </PlainSummary>

      <Section n="1" title="Responsable del tratamiento">
        <p>
          El responsable del tratamiento de los datos es el equipo de {BRAND.name}, con domicilio en la República
          Argentina y correo de contacto <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>.
        </p>
      </Section>

      <Section n="2" title="Datos que recopilamos">
        <p>
          <strong>Datos que nos proporcionás:</strong>
        </p>
        <Bullets
          items={[
            'Dirección de correo electrónico (obligatoria para crear la cuenta).',
            'Nombre visible, nombre de usuario e imagen de perfil, si decidís cargarlos.',
            'Tipo de cuenta (infantil, adolescente o adulta) y, opcionalmente, ciudad o barrio.',
            'Intereses ambientales seleccionados durante la configuración inicial.',
            'Contenidos que publiques: proyectos comunitarios, comentarios y participaciones.',
            'Si usás el botón de arrepentimiento o de baja: tu nombre, tu correo y, si lo indicás, el número de operación, sólo para procesar el pedido y dejar constancia de él.',
          ]}
        />
        <p>
          <strong>Datos generados por el uso del Servicio:</strong>
        </p>
        <Bullets
          items={[
            'Acciones registradas, fechas de realización, puntos, rachas, rangos e insignias obtenidas.',
            'Estimaciones de impacto ambiental derivadas de dichas acciones.',
            'Preferencias de la Aplicación, como tema visual, idioma y consentimiento publicitario.',
            'Datos técnicos mínimos necesarios para operar y asegurar el Servicio.',
          ]}
        />
        <p>
          <strong>No recopilamos</strong> datos de geolocalización precisa, ni datos sensibles en el sentido del
          artículo 2 de la Ley 25.326, ni datos de tarjetas o cuentas bancarias.
        </p>
      </Section>

      <Section n="2.b" title="Datos que genera tu actividad en La Plaza">
        <p>
          Al usar la parte social del Servicio se generan, además, estos datos, cada uno en su propia tabla:
        </p>
        <Bullets
          items={[
            'Publicaciones, respuestas y replantes (`feed_posts`): el texto, las imágenes, la fecha y los temas detectados.',
            'A quién seguís y quién te sigue (`follows`).',
            'Tus reacciones (`feed_reactions`) y tus guardados (`feed_saves`). Los guardados son privados y no tienen contador visible.',
            'Qué publicaciones viste (`feed_seen`), únicamente para no repetirte contenido. Se borran a los 7 días.',
            'A quién bloqueaste o silenciaste (`user_blocks`, `user_mutes`). Nunca se le informa a la otra persona.',
            'Las denuncias que presentaste (`content_reports`) y las decisiones de moderación (`moderation_actions`).',
          ]}
        />
        <p>
          Las imágenes que subís se procesan en tu propio dispositivo antes de enviarse: al recomprimirlas se
          eliminan los metadatos EXIF, incluida la ubicación GPS. Esa foto no viaja con las coordenadas de dónde la
          sacaste.
        </p>
      </Section>

      <Section n="3" title="Finalidades y base legal">
        <Bullets
          items={[
            'Prestar el Servicio: crear y gestionar tu cuenta, registrar acciones, calcular puntos y progreso (ejecución del vínculo contractual).',
            'Personalizar la experiencia: proponer acciones y novedades acordes a tus intereses y a tu tipo de cuenta (interés legítimo, revocable desde los ajustes).',
            'Seguridad e integridad: prevenir fraude, abuso y accesos no autorizados (interés legítimo).',
            'Comunicaciones operativas: avisos sobre tu cuenta, tu racha o cambios en el Servicio (ejecución contractual). Las notificaciones son configurables.',
            'Publicidad en la modalidad gratuita, conforme a la sección 5 (consentimiento).',
            'Cumplimiento de obligaciones legales cuando corresponda.',
          ]}
        />
      </Section>

      <Section n="4" title="Cuentas de niñas, niños y adolescentes">
        <p>
          Las cuentas infantiles (menores de 13 años) no se pueden empezar a usar sin la autorización de una persona
          adulta responsable: al crearla, esa persona indica su nombre y su vínculo (madre, padre, tutor o tutora, u
          otro familiar a cargo) y declara haber leído cómo funciona la cuenta, estos Términos y esta Política.
          Guardamos ese nombre, el vínculo y la fecha, solo como constancia de la autorización. A la niña o el niño le
          pedimos un apodo, nunca su nombre completo ni su provincia. Estas cuentas reciben un tratamiento reforzado:
        </p>
        <Bullets
          items={[
            'No se muestra publicidad de ningún tipo.',
            'No se realiza perfilado con fines publicitarios ni se comparten datos con redes de anuncios.',
            'No pueden contratar suscripciones ni realizar pagos.',
            'No tienen funciones sociales: no participan de la Plaza, no siguen a nadie, no reciben mensajes ni comentarios y no aparecen en búsquedas. Lo único que pueden mostrar es un proyecto ambiental, con las garantías que siguen.',
            'Las novedades son de fuentes elegidas y sobre temas adecuados a su edad (animales, plantas, ciencia, cuidado del ambiente), y se leen dentro de la Aplicación, sin enlaces hacia otros sitios.',
            'No usan funciones de inteligencia artificial.',
          ]}
        />
        <p>
          <strong>Proyectos de chicas y chicos.</strong> Una cuenta infantil puede mostrar un proyecto ambiental que hizo
          en su casa o en su escuela (un título, un texto corto y, si quiere, una foto). Es opcional y necesita un
          permiso aparte del de la cuenta:
        </p>
        <Bullets
          items={[
            'La persona adulta responsable da el permiso con su nombre y su vínculo, elige una clave y con ella aprueba cada proyecto. Sin esa aprobación el proyecto no llega a nuestros servidores.',
            'Una persona de nuestro equipo lo revisa antes de que se publique. No usamos inteligencia artificial para revisarlo.',
            'No pedimos ni mostramos nombre, edad, escuela, barrio ni ubicación, y no publicamos fotos en las que se vea a una persona. A la foto se le quitan la ubicación y los demás datos ocultos antes de salir del teléfono.',
            'Lo publicado lo ven solo otras cuentas infantiles, sin indicar de quién es. No admite comentarios, reacciones ni contacto.',
            'Con una sola denuncia el proyecto se oculta hasta que lo revisemos.',
            'Se puede borrar en cualquier momento, y la persona adulta puede retirar el permiso desde la misma pantalla: en ese caso se borran todos los proyectos y sus fotos. Si un proyecto no se publica, su foto se borra al decidirlo y el texto a los 30 días.',
            'No usamos estos proyectos para publicidad, ni los cedemos a terceros, ni los usamos para entrenar modelos.',
          ]}
        />
        <p>
          Las cuentas adolescentes (de 13 a 17 años) usan las funciones sociales con cuidados adicionales: reciben solo
          anuncios no personalizados, en el Mercado no ven precios ni categorías para mayores y no contactan a las
          tiendas, no organizan encuentros ni contratan servicios, y no usan funciones de inteligencia artificial.
        </p>
        <p>
          Si detectamos una cuenta infantil creada sin la debida autorización, procederemos a su eliminación. Las
          personas adultas responsables pueden solicitar el acceso, la rectificación o la supresión de los datos
          escribiendo a <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>.
        </p>
      </Section>

      <Section n="5" title="Publicidad y cookies">
        <p>
          En la modalidad gratuita, y exclusivamente para cuentas de personas mayores de 13 años, mostramos pocos
          espacios publicitarios: nunca en el inicio, tu mundo, tu perfil, durante una acción ni en los primeros días
          de una cuenta. También puede haber un anuncio al pie de la guía pública de acciones, que se lee sin cuenta.
          Los anuncios pueden ser de dos tipos:
        </p>
        <Bullets
          items={[
            'De Google AdSense, una red de terceros. Google y sus socios usan cookies para mostrar anuncios y medir su rendimiento, incluso según visitas anteriores a este y a otros sitios.',
            'Directos de anunciantes que contratan con nosotros, marcados como «Patrocinado». No usan cookies ni reciben datos tuyos: contamos cuántas veces se vieron y se tocaron, sin saber quién.',
          ]}
        />
        <p>
          Por defecto la publicidad es <strong>no personalizada</strong>: solo se personaliza si prestás tu
          consentimiento expreso, y podés revocarlo en cualquier momento desde Perfil → Ajustes → Publicidad. Las
          cuentas de 13 a 17 años reciben siempre anuncios no personalizados, y le indicamos a Google que se trata de
          una persona menor de edad para que aplique sus protecciones. Los anuncios directos se muestran a esas cuentas
          solo cuando el anunciante es apto para todo público. Aun así, Google puede usar cookies para
          limitar la frecuencia, medir y prevenir el fraude. Podés administrar la personalización de Google en{' '}
          <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">adssettings.google.com</a>,
          ver cómo usa Google los datos en{' '}
          <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">
            policies.google.com/technologies/partner-sites
          </a>{' '}
          y desactivar cookies de otras redes en{' '}
          <a href="https://www.aboutads.info/choices" target="_blank" rel="noopener noreferrer">aboutads.info</a>.
        </p>
        <p>
          Las personas suscriptas a {BRAND.name}+ no reciben publicidad y no se carga la biblioteca publicitaria. Si
          accedés desde el Espacio Económico Europeo, el Reino Unido o Suiza, te pedimos el consentimiento con una
          herramienta certificada por Google antes de usar cookies publicitarias.
        </p>
        <p>
          Utilizamos además cookies estrictamente necesarias para mantener tu sesión iniciada y recordar preferencias
          básicas. Sin ellas el Servicio no puede funcionar.
        </p>
      </Section>

      <Section n="6" title="Con quiénes compartimos datos">
        <p>No vendemos ni cedemos datos personales. Compartimos únicamente lo necesario con:</p>
        <Bullets
          items={[
            'Proveedor de infraestructura y base de datos, que aloja la información por cuenta y orden nuestra.',
            'Proveedor de identidad externo (Google), únicamente si elegís esa modalidad de ingreso.',
            'Proveedor de medios de pago, si contratás una suscripción; recibe únicamente los datos necesarios para procesar el cobro.',
            'Redes publicitarias, en los términos de la sección 5 y nunca respecto de cuentas infantiles.',
            'Autoridades competentes, cuando exista una obligación legal o un requerimiento judicial válido.',
          ]}
        />
        <p>
          Algunos proveedores pueden alojar información fuera de la República Argentina. En tales casos procuramos que
          existan garantías adecuadas conforme a la normativa vigente.
        </p>
      </Section>

      <Section n="7" title="Información pública dentro de la Aplicación">
        <p>
          Tu nombre visible, tu imagen de perfil, tu rango y tus puntos pueden resultar visibles para otras personas
          usuarias en tablas de posiciones, competencias y proyectos comunitarios en los que participes. Tu dirección
          de correo electrónico nunca se muestra públicamente.
        </p>
        <p>
          <strong>Tu perfil público</strong> (en <code>/perfil/tu-usuario</code>) muestra: nombre visible, usuario,{' '}
          {BRAND.mascot}, rango, provincia, biografía, cantidad de seguidores y seguidos, racha, puesto global,
          puntos por tema, títulos e insignias, y tus publicaciones. <strong>Nunca muestra tu barrio</strong> ni tu
          correo, aunque los tengamos cargados.
        </p>
        <p>
          <strong>Tus publicaciones son públicas.</strong> Cada una tiene un enlace permanente que funciona para
          cualquier persona, incluso sin cuenta. La vista previa que se genera al compartir ese enlace incluye tu
          nombre visible y el texto; no se genera para cuentas adolescentes ni para perfiles privados.
        </p>
        <p>
          <strong>Podés cerrar tu perfil.</strong> Las cuentas adolescentes arrancan visibles solo para quienes las
          siguen. Las cuentas infantiles no tienen perfil público en absoluto y no aparecen en búsquedas ni en
          sugerencias.
        </p>
        <p>
          <strong>Lo que nunca es público:</strong> tus guardados, qué publicaciones viste, a quién silenciaste o
          bloqueaste, y las denuncias que hayas presentado. No hay contador visible de ninguna de esas cosas.
        </p>
      </Section>

      <Section n="8" title="Conservación y borrado">
        <p>
          Conservamos tus datos mientras tu cuenta permanezca activa. Las publicaciones que viste
          (<code>feed_seen</code>, usado para no repetirte contenido) se borran automáticamente a los 7 días. Las
          novedades y contenidos de terceros se depuran periódicamente y no se vinculan a personas usuarias
          individuales.
        </p>
        <p>
          <strong>Al eliminar tu cuenta</strong> desde Ajustes se suprimen, de forma inmediata y verificada: tu
          perfil, tus publicaciones y respuestas, tus reacciones, tus guardados, tus impresiones, a quién seguís y
          quién te sigue, tus bloqueos y silencios, los permisos y proyectos de una cuenta infantil, y los archivos que
          hayas subido (fotos de publicaciones, de perfil, de proyectos y de verificación).
        </p>
        <p>
          <strong>Qué sobrevive y por qué:</strong> las denuncias que hayas presentado y las decisiones de moderación
          asociadas se conservan <em>sin tu identificador</em>, es decir sin poder vincularse a vos. Es el registro
          que permite revisar una decisión y responder ante una autoridad; conservarlo anonimizado es el equilibrio
          entre tu derecho de supresión y el derecho de otra persona a apelar.
        </p>
      </Section>

      <Section n="9" title="Seguridad">
        <p>
          Aplicamos medidas técnicas y organizativas razonables: cifrado en tránsito, control de acceso por fila a nivel
          de base de datos, autenticación gestionada por un proveedor especializado y principio de mínimo privilegio en
          el acceso interno. Ningún sistema es completamente invulnerable; ante un incidente que afecte
          significativamente tus datos, te informaremos y notificaremos a la autoridad de control cuando corresponda.
        </p>
      </Section>

      <Section n="10" title="Tus derechos">
        <p>
          Podés ejercer en cualquier momento los derechos de acceso, rectificación, actualización y supresión de tus
          datos personales, así como retirar los consentimientos prestados. Para hacerlo, utilizá los ajustes de la
          Aplicación o escribinos a <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>.
        </p>
        <p>
          Conforme al artículo 14, inciso 3 de la Ley 25.326, el titular de los datos puede ejercer el derecho de acceso
          de forma gratuita a intervalos no inferiores a seis meses, salvo interés legítimo acreditado.
        </p>
        <p>
          La <strong>Agencia de Acceso a la Información Pública</strong>, en su carácter de órgano de control de la Ley
          25.326, tiene la atribución de atender las denuncias y reclamos que se interpongan con relación al
          incumplimiento de las normas sobre protección de datos personales.
        </p>
      </Section>

      {/* Empresas (08_LEGAL_Y_CONFIANZA.md §7.1). Tres cosas que una PyME
          pregunta en la primera reunión, contestadas por escrito. */}
      <Section n="11" title="Datos de empresas del programa">
        <p>
          Si administrás una empresa dentro del programa de {BRAND.name}, además de lo anterior tratamos estos datos:
        </p>
        <Bullets
          items={[
            <>
              <strong>Datos de la empresa:</strong> nombre, rubro, tamaño, ubicación, sitio web, redes, CUIT si lo
              cargás, y la documentación que presentás para verificar el dominio o respaldar una afirmación. Se
              conservan mientras la empresa exista y 90 días después de darla de baja.
            </>,
            <>
              <strong>El dossier de mejora</strong> —consumos, procesos, restricciones— <strong>no se publica
              nunca</strong>: ni entero, ni en partes, ni agregado o anonimizado, sin tu consentimiento expreso. No lo
              vendemos ni lo cedemos, y solo se usa para generar y ajustar los objetivos de tu empresa. Ninguna otra
              empresa ni persona usuaria puede leerlo.
            </>,
            <>
              <strong>Los clics salientes se registran de forma agregada.</strong> La empresa ve cuántas personas
              salieron hacia su sitio y desde qué pantalla, nunca <em>quién</em>. No le mostramos a una empresa la
              identidad de quien tocó su listado, ni le damos forma de deducirla.
            </>,
          ]}
        />
        <p>
          <strong>Qué se manda a la inteligencia artificial.</strong> Para proponer objetivos o revisar el texto de un
          listado usamos un modelo de Google (Gemini). Le enviamos únicamente el contenido operativo necesario: rubro,
          tamaño, los datos del dossier y el texto del listado. <strong>Nunca</strong> le enviamos el CUIT, datos de
          contacto personales ni el nombre de quien administra la cuenta. Si el servicio no está disponible, el
          programa sigue funcionando por reglas propias y nada se interrumpe. La charla con {BRAND.mascot} y las
          recomendaciones de acciones con inteligencia artificial están disponibles solo para cuentas adultas: no
          enviamos a ningún modelo datos de cuentas infantiles ni adolescentes.
        </p>
      </Section>

      <Section n="12" title="Cambios en esta Política">
        <p>
          Podemos actualizar esta Política para reflejar cambios en el Servicio o en la normativa aplicable. Los cambios
          sustanciales se notificarán dentro de la Aplicación. La fecha de última actualización figura al inicio de este
          documento.
        </p>
      </Section>

      <Section n="13" title="Contacto">
        <p>
          Para cualquier consulta sobre esta Política o sobre el tratamiento de tus datos, escribinos a{' '}
          <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>. También podés consultar nuestros{' '}
          <Link href="/legal/terminos">Términos y Condiciones</Link>.
        </p>
      </Section>
    </article>
  );
}
