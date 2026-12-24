import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { LegalTitle, Section, Bullets, PlainSummary } from '@/components/legal/LegalDoc';

// The root layout already appends "· Brote" via its title template.
export const metadata: Metadata = {
  title: 'Términos y Condiciones',
  description: `Términos y Condiciones de uso de ${BRAND.name}.`,
};

const UPDATED = '23 de diciembre de 2026';

export default function TerminosPage() {
  return (
    <article>
      <LegalTitle
        title="Términos y Condiciones"
        updated={UPDATED}
        intro={`Estos Términos regulan el acceso y uso de ${BRAND.name}, una aplicación que propone acciones ambientales cotidianas y registra el progreso de cada persona usuaria. Al crear una cuenta o utilizar el servicio, aceptás estos Términos en su totalidad.`}
      />

      <PlainSummary>
        <p>
          Usás {BRAND.name} gratis. Registrás acciones ambientales por tu cuenta y de buena fe: nosotros no las
          verificamos, así que los puntos y el impacto son estimaciones, no certificados.
        </p>
        <p>
          Sos responsable de tu seguridad al hacer cualquier actividad. Podés borrar tu cuenta cuando quieras y tus
          datos se eliminan. Si tenés menos de 13 años necesitás autorización de una persona adulta responsable.
        </p>
        <p>
          Somos la plataforma: de lo que se publica en la Plaza responde quien lo publica, y de lo que se vende en el
          Mercado responde la tienda.
        </p>
      </PlainSummary>

      <Section n="1" title="Aceptación de los Términos">
        <p>
          Al registrarte, acceder o utilizar {BRAND.name} (en adelante, la «Aplicación» o el «Servicio») declarás haber
          leído, comprendido y aceptado estos Términos y Condiciones, así como la{' '}
          <Link href="/legal/privacidad">Política de Privacidad</Link>, que forma parte integrante de este acuerdo.
        </p>
        <p>
          Si no estás de acuerdo con alguna de estas disposiciones, debés abstenerte de utilizar el Servicio.
        </p>
      </Section>

      <Section n="2" title="Descripción del Servicio">
        <p>
          {BRAND.name} es una plataforma digital de carácter educativo y motivacional que propone acciones vinculadas al
          cuidado del ambiente, permite registrar su cumplimiento, otorga puntos y rangos de progreso, y estima el
          impacto ambiental asociado a dichas acciones.
        </p>
        <p>
          El Servicio se ofrece «tal cual» y puede modificarse, ampliarse o discontinuarse total o parcialmente. Nos
          reservamos el derecho de incorporar, modificar o retirar funcionalidades, contenidos y acciones propuestas.
        </p>
      </Section>

      <Section n="3" title="Registro, cuenta y edad mínima">
        <Bullets
          items={[
            'Para utilizar el Servicio debés crear una cuenta mediante correo electrónico o un proveedor de identidad externo (por ejemplo, Google).',
            'Te comprometés a brindar información veraz y a mantenerla actualizada.',
            'Sos responsable de la confidencialidad de tus credenciales y de toda actividad realizada desde tu cuenta.',
            'Las cuentas identificadas como infantiles (menores de 13 años) requieren la autorización y supervisión de una persona adulta responsable, que la presta al crear la cuenta; cuentan con contenidos, novedades y acciones adaptados, y no reciben publicidad ni pueden contratar suscripciones.',
            'Las cuentas adolescentes (de 13 a 17 años) no pueden organizar encuentros, contratar suscripciones, abrir tiendas ni contactar a las tiendas del Mercado, y no acceden a funciones de inteligencia artificial.',
            'El tipo de cuenta se elige al empezar según tu edad y no se puede cambiar desde la Aplicación. Declarar una edad falsa es un incumplimiento de estos Términos.',
            'Podemos suspender o cancelar cuentas que incumplan estos Términos, que registren actividad fraudulenta o que comprometan la seguridad de otras personas usuarias.',
          ]}
        />
      </Section>

      <Section n="4" title="Naturaleza de los puntos, rangos y métricas de impacto">
        <p>
          El registro de acciones se realiza mediante autodeclaración de la persona usuaria. {BRAND.name}{' '}
          <strong>no verifica ni audita</strong> la realización efectiva de las acciones informadas.
        </p>
        <p>
          En consecuencia, los puntos, rangos, insignias, posiciones en tablas y métricas de impacto ambiental
          constituyen <strong>estimaciones orientativas de carácter educativo</strong>, calculadas a partir de factores
          de referencia publicados por organismos y publicaciones especializadas. No constituyen mediciones
          certificadas, compensaciones de carbono, créditos ambientales, ni pueden invocarse con fines regulatorios,
          contables, comerciales o de reporte corporativo.
        </p>
        <p>
          Los puntos carecen de valor monetario, no son transferibles ni canjeables por dinero, y pueden ajustarse o
          reiniciarse cuando resulte necesario para preservar la integridad del sistema.
        </p>
      </Section>

      <Section n="5" title="Conducta de la persona usuaria">
        <p>Al utilizar el Servicio te comprometés a no:</p>
        <Bullets
          items={[
            'Registrar acciones que no hayas realizado o manipular el sistema de puntuación por cualquier medio, incluidos scripts, automatizaciones o cuentas múltiples.',
            'Publicar contenidos ilícitos, difamatorios, discriminatorios, violentos, engañosos o que vulneren derechos de terceros.',
            'Suplantar la identidad de otra persona u organización.',
            'Vulnerar, sondear o intentar acceder sin autorización a la infraestructura del Servicio o a cuentas ajenas.',
            'Utilizar el Servicio con fines comerciales no autorizados, ni extraer datos de forma masiva o automatizada.',
          ]}
        />
      </Section>

      <Section n="6" title="Contenido que publicás (La Plaza)">
        <p>
          La Plaza es la parte social del Servicio: podés publicar textos e imágenes, responder, reaccionar y seguir
          a otras personas. Las reglas concretas de convivencia están en las{' '}
          <Link href="/legal/normas">Normas de la comunidad</Link>, que forman parte de estos Términos.
        </p>
        <p>
          <strong>Tu contenido es público.</strong> Lo que publicás aparece con tu nombre visible y tu {BRAND.mascot},
          es accesible mediante un enlace permanente y puede ser visto por cualquier persona con ese enlace, tenga o
          no cuenta. No publiques nada que no quieras que sea público.
        </p>
        <p>
          <strong>Licencia.</strong> Conservás la titularidad de todo lo que publicás. Nos otorgás una licencia
          gratuita, no exclusiva, mundial y revocable para alojar, reproducir y mostrar ese contenido dentro del
          Servicio, con la única finalidad de operarlo. La licencia termina cuando borrás el contenido o tu cuenta,
          salvo respecto de copias que debamos conservar por obligación legal o de material ya compartido por
          terceros fuera del Servicio.
        </p>
        <p>
          <strong>Retiro de contenido.</strong> Podemos ocultar o eliminar contenido que incumpla las Normas de la
          comunidad, y suspender temporalmente la posibilidad de publicar cuando se sostengan tres denuncias en un
          plazo de 30 días. Toda decisión de moderación queda registrada y se notifica a quien publicó.
        </p>
        <p>
          <strong>Denuncias y apelación.</strong> Cualquier persona usuaria puede denunciar contenido desde el propio
          Servicio. Si considerás que una decisión fue equivocada, podés escribirnos a{' '}
          <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a> indicando el enlace de la publicación.
        </p>
        <p>
          <strong>Personas menores de edad.</strong> Las cuentas infantiles no tienen acceso a ninguna función social:
          no publican, no comentan, no reaccionan, no siguen ni son seguidas, no aparecen en búsquedas ni en
          sugerencias y no pueden ser mencionadas. Las cuentas adolescentes publican únicamente texto y su perfil es
          visible por defecto solo para quienes las siguen. Estas restricciones se aplican en el servidor.
        </p>
        <p>
          <strong>Contenido de terceros y retirada por derechos de autor.</strong> Las novedades provienen de medios
          de comunicación y se muestran con título, resumen breve, atribución de la fuente y enlace a la nota
          original. Si sos titular de derechos y entendés que un contenido no debe mostrarse, escribinos a{' '}
          <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a> con el enlace correspondiente.
        </p>
      </Section>

      <Section n="7" title="El papel de Brote: somos la plataforma">
        <p>
          {BRAND.name} pone a disposición el espacio donde las personas publican, organizan proyectos y muestran sus
          productos. No es autor de lo que publican las personas usuarias ni parte de lo que acuerdan entre ellas.
        </p>
        <Bullets
          items={[
            'Lo que se dice en la Plaza: cada persona es responsable de sus publicaciones, comentarios, imágenes y enlaces. No los revisamos antes de que aparezcan, no representan nuestra opinión y no garantizamos que sean exactos.',
            'Lo que se vende en el Mercado: los productos, precios, fotos y afirmaciones los carga cada tienda, que es responsable por ellos. Brote no vende, no cobra, no entrega ni interviene en la operación. La compra, la garantía, los cambios y las devoluciones son entre vos y la tienda, que debe cumplir la Ley 24.240 de Defensa del Consumidor.',
            'Los niveles de evidencia de los productos indican qué documentación revisamos. No son una certificación ni una garantía sobre el producto.',
            'La excepción son los proyectos que muestran las cuentas infantiles: necesitan la aprobación de la persona adulta responsable y los revisa nuestro equipo antes de publicarlos. Esa revisión busca cuidar a las chicas y los chicos; no certifica el proyecto.',
            'Los proyectos y encuentros: los organiza y los lleva adelante quien los crea, no Brote. No verificamos la identidad ni los antecedentes de quienes organizan o participan.',
          ]}
        />
        <p>
          <strong>Qué sí hacemos.</strong> Podés denunciar cualquier publicación, producto o proyecto desde la propia
          Aplicación o en <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>. Cuando nos enteramos de un
          contenido ilícito o que incumple estos Términos, lo revisamos y, si corresponde, lo retiramos.
        </p>
        <p>
          <strong>Hasta dónde llega.</strong> En la medida que permite la ley, {BRAND.name} no responde por los daños
          que surjan de lo que publican, venden u organizan las personas usuarias o las tiendas. Esto no limita los
          derechos irrenunciables de las personas consumidoras ni la responsabilidad que la ley nos asigne por nuestros
          propios actos.
        </p>
      </Section>

      <Section n="8" title="Seguridad en la realización de actividades">
        <p>
          Las acciones propuestas por {BRAND.name} son sugerencias de carácter general. La decisión de realizarlas es
          exclusivamente tuya y bajo tu propia responsabilidad.
        </p>
        <p>
          Debés evaluar tus condiciones físicas, el entorno, las condiciones climáticas y la normativa local aplicable
          antes de llevar adelante cualquier actividad, en especial aquellas que se desarrollen en espacios públicos,
          en la vía pública, en entornos naturales o en contacto con residuos, animales o cursos de agua. Las personas
          menores de edad deben contar con supervisión adulta.
        </p>
        <p>
          {BRAND.name} no será responsable por daños personales, materiales o a terceros derivados de la realización de
          las actividades propuestas.
        </p>
      </Section>

      <Section n="9" title="Contenido de terceros y novedades">
        <p>
          La Aplicación muestra titulares, resúmenes y enlaces a contenidos periodísticos y de divulgación producidos
          por terceros. Dichos contenidos pertenecen a sus respectivos titulares; {BRAND.name} no los produce, no
          garantiza su exactitud ni asume responsabilidad por ellos, y se limita a facilitar el acceso a la fuente
          original.
        </p>
        <p>
          Si sos titular de derechos y considerás que un contenido fue utilizado indebidamente, escribinos a{' '}
          <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a> y procederemos a su revisión.
        </p>
      </Section>

      <Section n="10" title="Suscripciones y pagos">
        <p>
          El Servicio ofrece una modalidad gratuita y una suscripción paga opcional («{BRAND.name}+»), que habilita
          funcionalidades adicionales y elimina la publicidad.
        </p>
        <Bullets
          items={[
            'Los pagos se procesan a través de un proveedor externo de medios de pago. No almacenamos datos de tarjetas ni credenciales bancarias.',
            'La suscripción se renueva automáticamente por períodos mensuales o anuales, según el plan elegido, hasta su cancelación.',
            'Podés darla de baja en cualquier momento, sin costo y sin registración previa, con el «Botón de baja de servicio» (/legal/baja) o desde la pantalla de Brote+; la baja surte efecto al finalizar el período ya abonado, conservando el acceso hasta esa fecha.',
            'Derecho de arrepentimiento: dentro de los 10 días corridos desde la contratación podés revocarla sin costo y sin dar motivos con el «Botón de arrepentimiento» (/legal/arrepentimiento), conforme al artículo 34 de la Ley 24.240 y al artículo 1110 del Código Civil y Comercial; te devolvemos lo cobrado por el mismo medio de pago.',
            'En los dos casos te informamos el código de tu pedido en el momento y por el mismo medio.',
            'Los precios pueden modificarse, notificándolo con antelación razonable. Las modificaciones no afectan períodos ya abonados.',
            'Las funcionalidades esenciales del Servicio permanecen disponibles en la modalidad gratuita.',
          ]}
        />
      </Section>

      <Section n="11" title="Publicidad">
        <p>
          La modalidad gratuita puede incluir espacios publicitarios provistos por redes de terceros (Google AdSense)
          o contratados directamente por anunciantes, marcados como «Patrocinado». La publicidad se identifica como
          tal y no se muestra a cuentas infantiles ni a personas suscriptas a {BRAND.name}+. {BRAND.name} no respalda
          los productos anunciados: la relación es con el anunciante. Podés
          gestionar la personalización de anuncios desde la Aplicación, conforme se detalla en la{' '}
          <Link href="/legal/privacidad">Política de Privacidad</Link>.
        </p>
      </Section>

      <Section n="12" title="Propiedad intelectual">
        <p>
          El software, la marca, el diseño, los textos, las ilustraciones y el personaje {BRAND.mascot} son titularidad
          de {BRAND.name} o de sus licenciantes, y se encuentran protegidos por la normativa de propiedad intelectual
          aplicable. No se cede ningún derecho sobre ellos más allá de la licencia de uso personal, limitada, revocable
          y no transferible necesaria para utilizar el Servicio.
        </p>
        <p>
          Conservás la titularidad de los contenidos que publiques. El alcance exacto de la licencia que nos otorgás
          está detallado en la cláusula 6.
        </p>
      </Section>

      <Section n="13" title="Disponibilidad y limitación de responsabilidad">
        <p>
          El Servicio se presta sin garantía de disponibilidad ininterrumpida ni de ausencia de errores. Pueden
          producirse interrupciones por mantenimiento, fallas técnicas o causas ajenas a nuestro control.
        </p>
        <p>
          En la máxima medida permitida por la legislación aplicable, {BRAND.name} no responderá por daños indirectos,
          lucro cesante, pérdida de datos o pérdida de oportunidades derivados del uso o de la imposibilidad de uso del
          Servicio. Nada de lo dispuesto limita los derechos que la normativa de defensa del consumidor reconoce de
          modo irrenunciable.
        </p>
      </Section>

      <Section n="14" title="Baja de la cuenta">
        <p>
          Podés eliminar tu cuenta en cualquier momento desde los ajustes de la Aplicación. La eliminación suprime tu
          perfil, tus publicaciones y respuestas, tus reacciones, tus guardados, a quién seguís y quién te sigue, tus
          bloqueos y silencios, y los archivos que hayas subido. Se conservan, sin poder vincularse a vos, las
          denuncias que hayas presentado y las decisiones de moderación asociadas, porque son el registro que hace
          posible revisar una decisión. Ver la{' '}
          <Link href="/legal/privacidad">Política de Privacidad</Link>.
        </p>
      </Section>

      <Section n="15" title="Modificaciones de los Términos">
        <p>
          Podemos actualizar estos Términos para reflejar cambios en el Servicio o en la normativa aplicable. Los
          cambios sustanciales se notificarán dentro de la Aplicación con antelación razonable. El uso continuado del
          Servicio tras la entrada en vigencia implica su aceptación.
        </p>
      </Section>

      <Section n="16" title="Ley aplicable y jurisdicción">
        <p>
          Estos Términos se rigen por las leyes de la República Argentina. Para toda controversia serán competentes los
          tribunales ordinarios de la Ciudad Autónoma de Buenos Aires, sin perjuicio del fuero que corresponda de modo
          irrenunciable a las personas consumidoras conforme a la Ley 24.240 de Defensa del Consumidor.
        </p>
      </Section>

      <Section n="17" title="Contacto">
        <p>
          Ante cualquier consulta sobre estos Términos podés escribirnos a{' '}
          <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>. El área responsable, el horario y la vía de reclamo ante
          Defensa del Consumidor están en <Link href="/legal/atencion">Atención al cliente</Link>.
        </p>
      </Section>
    </article>
  );
}
