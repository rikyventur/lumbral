// Texto de la ayuda que se abre con el botón «Reglas».
const LumbralRules = ((spark, D, target) => `
<h2>Cómo se juega</h2>
<p class="lead">Atrae criaturas con luces de colores. Cada criatura abarata las siguientes. Cuando alguien llega a <b>${target} de fulgor</b>, se termina la ronda y gana quien tenga más.</p>

<h3>Al empezar</h3>
<p>Recibes tres crías y te quedas una gratis. Ya cuenta para tu equipo.</p>

<h3>En tu turno, haz una de estas cosas</h3>
<dl>
  <dt>Tomar luces</dt><dd>3 de colores distintos, o 2 iguales si quedan al menos 4 de ese color en la banca.</dd>
  <dt>Reservar</dt><dd>Guarda una carta de la mesa, o la primera de un mazo sin enseñarla. Tomas 1 ${spark} si queda. Puedes tener 3 reservas y no se pueden descartar.</dd>
  <dt>Capturar</dt><dd>Paga el coste de una criatura de la mesa o de tu reserva. Cada bono de tu equipo descuenta 1 luz de su color. La ${spark} vale por cualquier color.</dd>
  <dt>Evolucionar</dt><dd>Si tienes la fase anterior, cambia tu criatura por la nueva sin pagar. La anterior se descarta: solo cuentan los puntos, el color y los linajes de la nueva. Hay criaturas que saltan de la fase I a la III, otras que se bifurcan y otras que no evolucionan: lo ves al tocar la carta.</dd>
  <dt>Fichar a un mentor</dt><dd>Si cumples sus requisitos, te acompaña y tomas 1 luz. Solo puedes tener uno: el nuevo sustituye al anterior.</dd>
</dl>
<p>Antes de tu acción puedes despedir gratis a tu mentor.</p>

<h3>Al acabar tu turno</h3>
<p>Si tienes más de 10 fichas, contando cada ${spark}, devuelves las que sobran. Después, si cumples lo que pide un ancestro, te visita y suma sus puntos. Solo recibes una visita por turno, y no cuenta como captura.</p>

<h3>La campana</h3>
<p>Algunas cartas llevan una campana. Cuando una de ellas sale a la mesa para cubrir un hueco, el mentor más antiguo de la fila se marcha y entra otro. Reservar a ciegas o capturar tu reserva no lo provoca.</p>

<h3>Linajes y ancestros</h3>
<p>Los linajes de tu equipo sirven para fichar mentores y para algunos efectos. Los de tus ancestros solo sirven para fichar.</p>

<h3>Final y desempate</h3>
<p>Se suman las criaturas, las visitas y los puntos finales del mentor que conserves. En empate gana quien tenga menos criaturas y, después, menos fichas. Si sigue el empate, la victoria se comparte.</p>

<h3>Variante de los campeones</h3>
<p>Es opcional y se marca antes de empezar. ${D.VARIANT.cards.map((id) => D.CARDS[id].name).join(' y ')} están en la mesa desde el principio. ${D.VARIANT.mentors.map((id) => D.MENTORS[id].name).join(' y ')} entran más tarde, en los puestos 11 y 12 de los mentores.</p>
`)(LumbralData.COLOR_NAMES[LumbralData.WILD], LumbralData, LumbralConfig.target);
