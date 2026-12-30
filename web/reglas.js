'use strict';
// Textos de las reglas. Se pintan en la pestaña Reglas (app.js).
window.REGLAS = {
  clave: [
    ['Manda el reloj de esta web', 'Las horas son previstas. Si empezamos más tarde, todo se mueve igual: recompras, descanso y ciegas.'],
    ['Primero el Bizum, luego las fichas', 'También en las recompras.'],
    ['Lo que dices en tu turno vale', 'Y las fichas se ponen de una vez, no a trozos.'],
    ['Solo ganas hasta lo que has puesto', 'Con 5.000 fichas no puedes ganarle 20.000 a nadie. Lo que sobra se juega aparte.'],
    ['Mandan las cartas, no lo que se diga', 'Las cartas se enseñan boca arriba y la mesa mira quién gana.'],
    ['Mira tus dos cartas antes de apostar', 'Si te falta o te sobra una y nadie ha hablado todavía, se reparte otra vez.'],
    ['Nadie recoge el bote hasta que esté claro', 'Se puede reclamar hasta que se reparte la mano siguiente. Después, ya no.'],
    ['El sobre es de quien se lleva sus últimas fichas', 'No siempre es quien gana el bote grande. Abajo hay un ejemplo.'],
    ['Si hay lío, manos quietas', 'Nadie toca cartas ni fichas y se llama a un organizador. Lo que decida vale.']
  ],
  grupos: [
    ['Botes: qué es de quién', [
      ['Cuando alguien va con todo', 'Solo juega contra los demás hasta la cantidad que él tenía. Con eso se hace el bote principal. Lo que los demás pongan de más va a un bote aparte, que él no puede ganar.'],
      ['Ejemplo', 'Ana va con todo con 5.000, Pau con 12.000 y Leo con 20.000.<table class="ej"><tbody><tr><td>Bote principal</td><td>5.000 de cada uno</td><td><b>15.000</b></td></tr><tr><td>Bote aparte, Pau y Leo</td><td>7.000 de cada uno</td><td><b>14.000</b></td></tr><tr><td>Vuelve a Leo</td><td>nadie se lo iguala</td><td><b>8.000</b></td></tr></tbody></table>Si Ana tiene la mejor mano, gana 15.000 y nada más. Los 14.000 son para el mejor entre Pau y Leo.'],
      ['En qué orden se reparte', 'Las fichas se cuentan y se separan antes de sacar las cartas que falten. Al final se resuelve primero el bote aparte y después el principal.'],
      ['Si te has retirado', 'Lo que habías puesto se queda en el bote y ya no puedes ganar nada de él.'],
      ['Quién gana', 'La mejor mano de cinco cartas entre tus dos y las cinco de la mesa. Puedes usar dos, una o ninguna de las tuyas. Si alguien dice mal lo que lleva, no importa: cuentan las cartas.'],
      ['Si lleváis la misma jugada', 'Gana la más alta. Si es igual, deciden las cartas que quedan hasta completar cinco, de mayor a menor. Si las cinco son iguales, se reparte el bote. Los palos no desempatan.'],
      ['Ficha que no se puede dividir', 'Para el primero de los que empatan a la izquierda de quien reparte. Cada bote se divide por separado.'],
      ['Quién enseña primero', 'Con todo dentro y sin más apuestas posibles, todos a la vez y antes de sacar más cartas. Si no, empieza quien hizo la última apuesta en la última ronda. Si nadie apostó en ella, el primero a la izquierda de quien reparte.'],
      ['Si todos se retiran', 'El último que queda gana sin tener que enseñar.']
    ]],
    ['Antes de empezar', [
      ['Modalidad', 'Texas Hold’em sin límite. Todos empiezan con 20.000 fichas.'],
      ['Tu plaza', 'Es tuya cuando se acepta tu Bizum de 40 €. Sin pagar no entras en el sorteo.'],
      ['Si llegas tarde', 'Puedes entrar hasta que se cierren las recompras, con tus 20.000 fichas. Hasta que llegues no tienes sitio ni pagas ciegas.'],
      ['Sitios', 'Mesa y sitio salen por sorteo en esta web, delante de todos. No se cambian.'],
      ['Quién reparte', 'Empieza el sitio 1. Reparte cada uno en su turno y pasa al siguiente que siga jugando, en el sentido del reloj.']
    ]],
    ['Recompras', [
      ['Cuándo', 'Solo al quedarte a cero y dos veces como mucho. Tú eliges: 20 € por 10.000 fichas, 30 € por 15.000 o 40 € por 20.000. Vuelves a tu mismo sitio en la mano siguiente a que llegue tu Bizum.'],
      ['Hasta cuándo', 'Hasta que el reloj llega al descanso, sobre las 20:25. Si tu mano había empezado antes, todavía puedes recomprar al acabarla. Una mano empieza al darse la primera carta.'],
      ['Si no recompras', 'Quedas fuera. En esta parte nadie abre sobre: el dinero de las recompras va a premios.'],
      ['Después del descanso', 'Quien se queda a cero está eliminado.']
    ]],
    ['Apostar', [
      ['Ciegas', 'Las ponen los dos siguientes a quien reparte. El primer nivel dura 25 minutos y los demás, 15. Si suben con una mano en juego, cuentan desde la siguiente.'],
      ['Cuando quedan dos', 'Quien reparte pone la ciega pequeña. Habla primero antes de las tres primeras cartas y segundo a partir de ahí.'],
      ['Subida mínima', 'Lo mismo que la última subida. Si la ciega es 200 y alguien sube a 600, ha subido 400: la siguiente subida es a 1.000 como mínimo.'],
      ['Una sola ficha', 'Si hay que igualar y pones una ficha más grande sin decir nada, estás igualando, no subiendo. Para subir, dilo antes.'],
      ['Hablar fuera de turno', 'Lo que digas vale si nadie sube antes de llegar a ti. Si alguien sube, puedes cambiar.'],
      ['Ir con todo por menos de una subida', 'Se puede. Pero quien ya había hablado solo puede igualar o retirarse, no volver a subir.'],
      ['Todo dentro', 'Dilo en voz alta y empuja las fichas. Se cuentan antes de que el otro decida, si lo pide.']
    ]],
    ['Errores al barajar y repartir', [
      ['Cuándo se reparte otra vez', 'Si faltan o sobran cartas, se han saltado a alguien o reparte quien no toca, y nadie ha hablado todavía: se recogen todas las cartas, se baraja y se reparte otra vez. Reparte quien tocaba y las ciegas no cambian. Hablar es igualar, subir o retirarse; poner las ciegas no cuenta.'],
      ['Se ve una carta al barajar o cortar', 'Se baraja otra vez.'],
      ['Se ve una carta al repartir', 'No se reparte otra vez. Se enseña a todos, se quema y ese jugador recibe la siguiente carta de la baraja. Se sigue repartiendo igual, sea la carta que sea: todos tienen la misma información.'],
      ['Enseñas tú una carta tuya', 'Es cosa tuya: la mano sigue y juegas con ella.'],
      ['Te falta o te sobra una carta', 'Si nadie ha hablado, se reparte otra vez. Si ya ha hablado alguien, tu mano no vale: quedas fuera de ella y lo que hayas puesto se queda en el bote. Los demás siguen.'],
      ['Se han saltado a alguien o reparte quien no toca', 'Si nadie ha hablado, se reparte otra vez, bien. Si ya ha hablado alguien, la mano sigue, y en la siguiente se vuelve al orden correcto.'],
      ['Salen cuatro cartas en vez de tres', 'Se ponen las cuatro boca abajo, se mezclan y se quita una al azar. Las otras tres son las buenas.'],
      ['Se saca una carta de la mesa antes de tiempo', 'Si faltaba alguien por hablar, esa carta vuelve a la baraja. Se termina de apostar, se baraja lo que queda y se saca otra vez. Las cartas anteriores de la mesa no cambian.'],
      ['Se olvida quemar una carta', 'Quemar es apartar una boca abajo antes de sacar las de la mesa. Si se olvida, valen las que han salido.'],
      ['Hay una carta boca arriba en la baraja', 'Se aparta y se usa la siguiente.'],
      ['Hay una carta repetida o la baraja está mal', 'La mano se anula. Cada uno recupera lo que había puesto y se cambia de baraja. Si la mano ya había terminado, vale.']
    ]],
    ['Cartas', [
      ['Protege tus cartas', 'Si se mezclan con las descartadas, quedan fuera de la mano.'],
      ['Una mano, un jugador', 'No se enseñan cartas ni se comenta la mano mientras se juega. Quien está en la mano, sin móvil, salvo un organizador que esté apuntando algo.']
    ]],
    ['En la mesa', [
      ['Fichas a la vista', 'Las grandes, delante. No se guardan, no se prestan y no salen de la mesa, salvo si te cambian de mesa.'],
      ['Pedir tiempo', 'En las eliminaciones, si alguien tarda demasiado, cualquiera de su mesa puede pedir tiempo. Desde ahí tiene 30 segundos. Si se acaban, pasa si no hay apuesta que igualar; si la hay, tira las cartas.'],
      ['Si te levantas', 'Tus ciegas se siguen poniendo y tus cartas se tiran. Si te vas del todo, igual: tus fichas se quedan hasta que se acaben.'],
      ['Cambio de mesa', 'Si una mesa tiene dos jugadores más que otra, se mueve uno por sorteo. Acaba su mano, lleva todas sus fichas y juega la siguiente en el sitio que le salga, con la ciega que toque ahí.'],
      ['Cierre de mesa', 'Cuando cabéis en menos mesas, se cierra una y se sortean sus sitios. Con nueve jugadores se sortea la mesa final.'],
      ['Fichas pequeñas', 'Las de 100 se cambian en el descanso y las de 500 al llegar a las ciegas 2.000 / 4.000. Lo que no llegue a una ficha mayor se redondea a tu favor.']
    ]],
    ['Eliminaciones y sobres', [
      ['Cómo son', 'Están en esta web, no son de papel. Al cerrar las recompras se crea uno por cada eliminación que queda. Se ve qué importes quedan, pero no en qué sobre está cada uno.'],
      ['Quién lo abre', 'Quien gana el último bote en el que tenía fichas el eliminado. En el ejemplo de los botes, si Ana gana el principal y Leo el aparte, Pau queda fuera y el sobre es de Leo, no de Ana.'],
      ['Si empatan', 'Si ese bote se reparte, abren un sobre y se divide a partes iguales.'],
      ['Dos eliminados en la misma mano', 'Hay un sobre por cada uno, con la misma regla. Queda por delante quien empezó la mano con más fichas. Si tenían las mismas, quien llevaba mejor mano.'],
      ['Cómo se abre', 'Un organizador apunta la eliminación. Tú eliges el sobre en tu móvil, el mismo con el que te apuntaste. Si no puedes, te lo abre un organizador contigo delante.'],
      ['Si luego te eliminan', 'Lo de tus sobres sigue siendo tuyo.']
    ]],
    ['Final, pactos y cobro', [
      ['Premios', 'De todo lo recaudado se quitan 100 € de gastos (maletín de fichas y comida) y los sobres. Lo demás va a premios. Cobran tres; si se recaudan 1.120 € o más, cuatro. Salen en En directo y quedan fijos al acabar el descanso.'],
      ['Pactos', 'Solo si están de acuerdo todos los que quedan, sin presionar a nadie. Entran sus premios y los sobres sin abrir. Antes se abren los que estén pendientes. Una vez confirmado en la web, no hay vuelta atrás.'],
      ['Cobro', 'Premios y sobres se pagan por Bizum al terminar. La web enseña lo que se lleva cada uno.']
    ]],
    ['Si hay un lío', [
      ['Qué se hace', 'Nadie toca cartas ni fichas. La mesa cuenta lo que ha pasado y decide un organizador. Vale lo que se ve en la mesa por encima de lo que alguien recuerda.'],
      ['Si el organizador está en esa mano', 'Decide el otro. Si están los dos, alguien de otra mesa o que ya esté eliminado.'],
      ['Hasta cuándo se reclama', 'Hasta que se da la primera carta de la mano siguiente. Después, lo hecho vale.'],
      ['Si la web está mal', 'Avisa en el momento y un organizador lo corrige. Cuenta lo que pasó en la mesa.'],
      ['Lo que no esté aquí', 'Lo deciden los organizadores, y lo que digan vale.']
    ]]
  ],
  manos: [
    ['Escalera de color', 'Cinco seguidas del mismo palo', '5 6 7 8 9 ♠'],
    ['Póker', 'Cuatro iguales', 'K K K K'],
    ['Full', 'Trío y pareja', '8 8 8 J J'],
    ['Color', 'Cinco del mismo palo', '2 6 9 J A ♥'],
    ['Escalera', 'Cinco seguidas. El as vale de 1 o por encima del rey', '4 5 6 7 8'],
    ['Trío', 'Tres iguales', 'Q Q Q'],
    ['Doble pareja', 'Dos parejas', 'A A 6 6'],
    ['Pareja', 'Dos iguales', '10 10'],
    ['Carta alta', 'Nada de lo anterior', 'A']
  ]
};
