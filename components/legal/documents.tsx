// Text of the legal documents. Each section: a title and paragraphs or lists (plain JSX).
// Reviewed wording should come from a Nicaraguan lawyer before relying on it in a dispute.
import { LEGAL, legalPhone } from "@/lib/legal";

export interface LegalSection { title: string; body: React.ReactNode }

const P = LEGAL.provider;
const S = LEGAL.product;

export const TERMS: LegalSection[] = [
  { title: "Quiénes somos y qué aceptas", body: <>
    <p>{S} es un sistema en línea para administrar negocios (ventas, inventario, caja, restaurantes y tiendas colectivas), desarrollado y operado por {P}, con domicilio en {LEGAL.city} (en adelante, &quot;el Proveedor&quot;).</p>
    <p>Al crear una cuenta o usar {S}, la persona que registra el negocio (&quot;el Cliente&quot;) acepta estos Términos y Condiciones y la Política de Privacidad, en nombre propio y del negocio que representa. Si no está de acuerdo, no debe usar el servicio.</p>
  </> },
  { title: "El servicio", body: <>
    <p>{S} se ofrece como software en la nube: se usa desde el navegador del celular, la tablet o la computadora, sin instalar programas. Las funciones disponibles dependen del tipo de negocio y del plan contratado.</p>
    <p>El Proveedor puede mejorar, cambiar o retirar funciones para mantener el servicio seguro y útil. Si un cambio quita una función importante del plan del Cliente, se le avisará con anticipación razonable.</p>
  </> },
  { title: "Prueba gratis", body: <>
    <p>Cada negocio nuevo tiene una prueba gratis por el tiempo publicado en el sitio. Durante la prueba no se cobra nada. Al terminar, para seguir usando {S} el Cliente debe aceptar el Contrato de Servicio y pagar el plan elegido; si no lo hace, el acceso se bloquea, pero sus datos se conservan según la sección &quot;Tus datos&quot;.</p>
  </> },
  { title: "Cuenta, usuarios y seguridad", body: <>
    <ul>
      <li>El Cliente es responsable de la veracidad de los datos de registro y de quién usa sus cuentas y PIN.</li>
      <li>Las contraseñas y PIN son personales. El Cliente debe avisar de inmediato si sospecha un acceso no autorizado.</li>
      <li>El Cliente es responsable de lo que su personal registre o modifique en el sistema.</li>
    </ul>
  </> },
  { title: "Pagos y planes", body: <>
    <p>El precio, la forma de pago y la duración del plan se rigen por el Contrato de Servicio aceptado por el Cliente. Los pagos son por adelantado y no son reembolsables por períodos parcialmente usados, salvo error del Proveedor.</p>
    <p>Si un pago se atrasa, el servicio puede pasar a un período de gracia y luego bloquearse hasta que se regularice.</p>
  </> },
  { title: "Uso permitido", body: <>
    <p>El Cliente se compromete a no:</p>
    <ul>
      <li>usar {S} para actividades ilegales, fraude o para registrar información falsa con fines de engaño;</li>
      <li>intentar acceder a datos de otros negocios, vulnerar la seguridad o sobrecargar el sistema;</li>
      <li>copiar, revender, descompilar o crear productos derivados del software.</li>
    </ul>
    <p>El Proveedor puede suspender una cuenta que incumpla estas reglas, avisando al Cliente salvo que la urgencia lo impida.</p>
  </> },
  { title: "Tus datos", body: <>
    <p>Los datos que el Cliente registra (productos, ventas, clientes, personal) le pertenecen. El Proveedor los trata solo para prestar el servicio, según la Política de Privacidad.</p>
    <p>Al terminar el servicio, el Cliente puede pedir una copia de sus datos. El Proveedor los conserva {LEGAL.dataRetentionDays} días por si el Cliente vuelve y después los elimina, salvo lo que la ley obligue a guardar.</p>
  </> },
  { title: "Obligaciones fiscales", body: <>
    <p>Los tickets, recibos y reportes de {S} son registros internos de control. Salvo que el Proveedor indique por escrito lo contrario, {S} no es un sistema de facturación autorizado por la Dirección General de Ingresos (DGI). El cumplimiento de las obligaciones tributarias del negocio corresponde al Cliente.</p>
  </> },
  { title: "Disponibilidad y responsabilidad", body: <>
    <p>El Proveedor hace su mejor esfuerzo para que {S} esté disponible y seguro, con respaldos de la información, pero no garantiza que funcione sin interrupciones: puede haber mantenimientos, fallas de internet o de proveedores externos.</p>
    <p>En la medida que la ley lo permita, la responsabilidad total del Proveedor frente al Cliente se limita al monto pagado por el Cliente en los tres meses anteriores al hecho que la origine. El Proveedor no responde por ganancias dejadas de percibir ni por daños indirectos.</p>
  </> },
  { title: "Propiedad intelectual", body: <>
    <p>El software, el nombre {S}, sus logos y diseños son propiedad del Proveedor. El Cliente recibe una licencia de uso, personal e intransferible, mientras su cuenta esté activa. Las marcas y logos del Cliente siguen siendo suyos.</p>
  </> },
  { title: "Cambios a estos términos", body: <>
    <p>El Proveedor puede actualizar estos Términos. Si el cambio es importante, avisará al Cliente con al menos {LEGAL.termNoticeDays} días de anticipación por la app, correo o WhatsApp. Seguir usando el servicio después de esa fecha significa aceptar los cambios.</p>
  </> },
  { title: "Ley aplicable y contacto", body: <>
    <p>Estos Términos se rigen por las leyes de la República de Nicaragua. Cualquier diferencia se intentará resolver primero de buena fe; si no es posible, se someterá a los tribunales competentes de {LEGAL.city}.</p>
    <p>Contacto: WhatsApp {legalPhone()}.</p>
  </> },
];

export const PRIVACY: LegalSection[] = [
  { title: "Responsable", body: <>
    <p>{P}, con domicilio en {LEGAL.city}, es responsable de los datos personales de las personas que se registran en {S} (dueñas de negocios y sus usuarios). Esta política se basa en la Ley No. 787, Ley de Protección de Datos Personales de Nicaragua.</p>
    <p>Respecto de los datos que cada negocio registra sobre sus propios clientes, personal o proveedores, el negocio es el responsable y {P} actúa como encargado del tratamiento: solo los guarda y procesa para prestarle el servicio.</p>
  </> },
  { title: "Qué datos recopilamos", body: <>
    <ul>
      <li><b>De la cuenta:</b> nombre, correo, número de WhatsApp, nombre y tipo del negocio.</li>
      <li><b>De la operación:</b> productos, ventas, pagos, inventario, caja, órdenes, personal y clientes que el negocio registre.</li>
      <li><b>Técnicos:</b> dirección IP y datos básicos del dispositivo, para seguridad y para evitar abusos.</li>
      <li><b>Imágenes:</b> logos y fotos que el negocio sube voluntariamente.</li>
    </ul>
  </> },
  { title: "Para qué los usamos", body: <>
    <ul>
      <li>Prestar el servicio, mostrar reportes y respaldar la información.</li>
      <li>Dar soporte, avisar de pagos, cambios o problemas del servicio.</li>
      <li>Proteger la seguridad del sistema y prevenir fraudes.</li>
      <li>Mejorar {S} con estadísticas agregadas que no identifican a nadie.</li>
    </ul>
    <p>No vendemos ni alquilamos datos personales. No usamos los datos de los clientes de un negocio para fines propios.</p>
  </> },
  { title: "Con quién los compartimos", body: <>
    <p>Solo con proveedores tecnológicos necesarios para operar el servicio (alojamiento, base de datos y envío de mensajes), que pueden estar fuera de Nicaragua y que deben protegerlos con medidas de seguridad adecuadas. También cuando una autoridad competente lo exija conforme a la ley.</p>
  </> },
  { title: "Seguridad", body: <>
    <p>Usamos conexiones cifradas, contraseñas protegidas, separación de datos por negocio, permisos por rol y verificación en dos pasos para la administración. Ningún sistema es infalible; si ocurre un incidente que afecte datos personales, avisaremos a los afectados.</p>
  </> },
  { title: "Cuánto tiempo los guardamos", body: <>
    <p>Mientras la cuenta esté activa y hasta {LEGAL.dataRetentionDays} días después de terminado el servicio, salvo que la ley exija conservarlos por más tiempo.</p>
  </> },
  { title: "Tus derechos", body: <>
    <p>Puedes pedir acceso, rectificación, cancelación u oposición al tratamiento de tus datos personales, escribiéndonos por WhatsApp al {legalPhone()}. Respondemos en un plazo razonable. Si eres cliente de un negocio que usa {S}, dirige tu solicitud a ese negocio y nosotros le ayudaremos a atenderla.</p>
  </> },
  { title: "Cookies", body: <>
    <p>Usamos solo las cookies y el almacenamiento local necesarios para mantener la sesión iniciada y recordar preferencias del dispositivo (como el modo oscuro). No usamos cookies de publicidad.</p>
  </> },
  { title: "Cambios", body: <>
    <p>Podemos actualizar esta política. La versión vigente siempre estará en esta página, con su fecha de actualización.</p>
  </> },
];

export interface ContractParties {
  business: string;
  owner?: string | null;
  monthlyFee: string;
  planName: string;
}

/** Contrato de Prestación de Servicios. With `parties` it is filled in for one business (in-app acceptance). */
export function contractSections(parties?: ContractParties): LegalSection[] {
  const business = parties?.business ?? "[nombre del negocio]";
  const fee = parties?.monthlyFee ?? "[precio del plan]";
  const plan = parties?.planName ?? "[plan contratado]";
  return [
    { title: "Partes", body: <>
      <p><b>El Proveedor:</b> {P}, con domicilio en {LEGAL.city}, desarrollador y operador de {S}.</p>
      <p><b>El Cliente:</b> {business}{parties?.owner ? <>, representado por {parties.owner}</> : null}, quien acepta este contrato electrónicamente desde su cuenta.</p>
    </> },
    { title: "Primera. Objeto", body: <>
      <p>El Proveedor presta al Cliente el servicio de software en línea {S} para la administración de su negocio, en las condiciones de los Términos y Condiciones y de la Política de Privacidad, que forman parte de este contrato.</p>
    </> },
    { title: "Segunda. Plan y precio", body: <>
      <p>El Cliente contrata el plan <b>{plan}</b> por <b>{fee} al mes</b>, por negocio. El precio puede cambiar con un aviso previo de al menos {LEGAL.priceNoticeDays} días; el nuevo precio aplica a partir del siguiente período pagado.</p>
    </> },
    { title: "Tercera. Forma de pago", body: <>
      <p>El pago es mensual y por adelantado, por transferencia, depósito o efectivo, en las cuentas o formas que indique el Proveedor. Cada pago cubre el período que se confirma en Configuración → Suscripción.</p>
    </> },
    { title: "Cuarta. Vigencia y renovación", body: <>
      <p>Este contrato inicia cuando el Cliente lo acepta y se renueva automáticamente cada mes con cada pago. Cualquiera de las partes puede terminarlo avisando a la otra con {LEGAL.termNoticeDays} días de anticipación. Los meses ya pagados no son reembolsables.</p>
    </> },
    { title: "Quinta. Atraso y suspensión", body: <>
      <p>Si el pago no se recibe a tiempo, el servicio continúa durante un período de gracia; después, el acceso se suspende hasta que el pago se regularice, sin que se pierdan los datos durante el plazo de conservación.</p>
    </> },
    { title: "Sexta. Obligaciones del Proveedor", body: <>
      <ul>
        <li>Mantener el servicio funcionando y con respaldos, con su mejor esfuerzo.</li>
        <li>Dar soporte por WhatsApp en el horario publicado.</li>
        <li>Proteger la confidencialidad de la información del Cliente.</li>
      </ul>
    </> },
    { title: "Séptima. Obligaciones del Cliente", body: <>
      <ul>
        <li>Pagar a tiempo el plan contratado.</li>
        <li>Usar el servicio conforme a los Términos y a la ley, y cuidar el acceso de su personal.</li>
        <li>Cumplir sus propias obligaciones fiscales y laborales.</li>
      </ul>
    </> },
    { title: "Octava. Datos y confidencialidad", body: <>
      <p>La información del negocio es propiedad del Cliente. El Proveedor no la divulgará a terceros salvo lo necesario para prestar el servicio o por orden de autoridad competente. Al terminar el contrato, el Cliente puede solicitar una copia de sus datos dentro de los {LEGAL.dataRetentionDays} días siguientes.</p>
    </> },
    { title: "Novena. Responsabilidad", body: <>
      <p>La responsabilidad del Proveedor se limita a lo establecido en los Términos y Condiciones. Ninguna de las partes responde por incumplimientos causados por fuerza mayor o caso fortuito.</p>
    </> },
    { title: "Décima. Aceptación electrónica, ley y jurisdicción", body: <>
      <p>Las partes reconocen la validez de la aceptación electrónica de este contrato, que queda registrada con fecha, hora, versión y usuario, conforme a la legislación nicaragüense sobre documentos y firma electrónica. Este contrato se rige por las leyes de la República de Nicaragua y las partes se someten a los tribunales competentes de {LEGAL.city}.</p>
    </> },
  ];
}
