Actúa como un Senior UI/UX Designer + Frontend Engineer especializado en React Native, diseño de sistemas y aplicaciones móviles modernas.

Quiero que modernices visualmente el frontend actual del proyecto Canchas utilizando las skills de diseño disponibles en Claude Code, incluyendo las relacionadas con UI/UX, Design Systems, tipografía, espaciado, componentes, accesibilidad y microinteracciones.

OBJETIVO

Transformar el frontend actual de Canchas en una aplicación móvil moderna, profesional, consistente y visualmente atractiva, manteniendo exactamente la funcionalidad existente.

La prioridad es mejorar la experiencia y apariencia visual, NO desarrollar nuevas funcionalidades.

REGLA FUNDAMENTAL

NO debes modificar la funcionalidad existente.

No modificar:

- Lógica de negocio.
- Endpoints.
- Servicios.
- Hooks de negocio.
- Stores.
- Estado global.
- Modelos.
- DTOs.
- Validaciones.
- Autenticación.
- Autorización.
- Navegación funcional.
- Rutas.
- Persistencia.
- Integraciones.
- Flujos existentes.

Si necesitas modificar un componente para mejorar su apariencia, limita los cambios a presentación, estilos, estructura visual y composición UI.

ANTES DE MODIFICAR

1. Analiza completamente la estructura actual del frontend.
2. Identifica la arquitectura utilizada.
3. Identifica componentes reutilizables existentes.
4. Identifica estilos duplicados.
5. Identifica colores, fuentes, tamaños, spacing y dimensiones definidos directamente dentro de componentes.
6. Identifica oportunidades para crear un Design System.
7. Analiza las principales pantallas existentes.
8. Determina qué elementos visuales deben estandarizarse.
9. Revisa las skills de diseño disponibles y utilízalas para orientar las decisiones visuales.
10. No empieces modificando código inmediatamente. Primero analiza y define la estrategia visual.

DESIGN SYSTEM

Implementa un Design System centralizado.

La aplicación debe tener una única fuente de verdad para:

- Colores.
- Tipografía.
- Font sizes.
- Font weights.
- Line heights.
- Spacing.
- Border radius.
- Bordes.
- Sombras/elevaciones.
- Dimensiones.
- Tamaños de componentes.
- Estados visuales.

La arquitectura exacta debe adaptarse al proyecto existente.

El objetivo es que posteriormente pueda cambiar toda la identidad visual modificando únicamente los archivos centrales del Design System.

Por ejemplo:

Cambiar el color principal:

theme/colors.ts

Cambiar la tipografía:

theme/typography.ts

Cambiar spacing:

theme/spacing.ts

Cambiar radios:

theme/radius.ts

No quiero tener valores visuales duplicados por toda la aplicación.

EVITAR

No hagas esto:

backgroundColor: "#2563EB"
padding: 17
borderRadius: 13
fontSize: 15

repetido en múltiples componentes.

Preferir:

colors.primary
spacing.md
radius.md
typography.body

o el equivalente apropiado para la arquitectura existente.

COLORES

Define una paleta profesional y coherente para una aplicación deportiva de reserva y gestión de canchas.

Debe contemplar como mínimo:

- primary
- primaryDark
- primaryLight
- secondary
- background
- surface
- surfaceSecondary
- text
- textSecondary
- textDisabled
- border
- success
- warning
- error
- info
- disabled

La paleta debe ser consistente y tener suficiente contraste.

TIPOGRAFÍA

Centraliza completamente la tipografía.

Define:

- Familia.
- H1.
- H2.
- H3.
- Title.
- Subtitle.
- Body.
- BodySmall.
- Caption.
- Label.
- Button.

Utiliza una escala tipográfica coherente.

Debe ser posible cambiar la familia tipográfica global desde una única configuración.

SPACING

Implementa una escala consistente de spacing.

Por ejemplo:

xs
sm
md
lg
xl
xxl

Evita valores arbitrarios cuando puedan utilizarse tokens del Design System.

BOTONES

Estandariza todos los botones.

Como mínimo:

- Primary.
- Secondary.
- Outline.
- Ghost.
- Danger.

Define centralmente:

- Altura.
- Padding.
- Border radius.
- Tipografía.
- Font weight.
- Iconos.
- Estados.
- Loading.
- Disabled.
- Pressed.
- Focus/active cuando aplique.

Todos los botones deben mantener el mismo lenguaje visual.

INPUTS

Estandariza todos los campos:

- Input.
- Select.
- Date picker.
- Search.
- Textarea si existe.

Define:

- Altura.
- Padding.
- Border.
- Radius.
- Label.
- Placeholder.
- Focus.
- Error.
- Disabled.
- Iconos.

No modifiques las validaciones existentes.

CARDS

Estandariza las cards utilizadas en la aplicación:

- Padding.
- Border radius.
- Border.
- Background.
- Shadow/elevation.
- Espaciado interno.
- Jerarquía visual.

NAVEGACIÓN

Mejora visualmente:

- Header.
- Tab navigation.
- Bottom navigation.
- Back button.
- Iconos.
- Estados seleccionados.
- Estados no seleccionados.

Sin modificar la navegación funcional.

PANTALLAS

Aplica el nuevo Design System progresivamente a las pantallas existentes.

Prioriza:

1. Login/autenticación.
2. Home.
3. Perfil.
4. Listado de canchas.
5. Detalle de cancha.
6. Reserva.
7. Partidos/encuentros.
8. Equipos.
9. Invitaciones.
10. Torneos.
11. Pantallas administrativas.
12. Configuración.

Adapta la lista a las pantallas realmente existentes en el proyecto.

MICROINTERACCIONES

Cuando sea apropiado, agrega mejoras visuales como:

- Press feedback.
- Transiciones suaves.
- Loading states.
- Skeletons.
- Estados vacíos.
- Estados de error.
- Animaciones ligeras.

No agregues animaciones excesivas.

Las microinteracciones no deben modificar el comportamiento funcional.

RESPONSIVE

La interfaz debe adaptarse correctamente a diferentes tamaños de dispositivos móviles.

Evita layouts rígidos.

ACCESIBILIDAD

Mantén buenas prácticas de accesibilidad:

- Contraste adecuado.
- Tamaños táctiles apropiados.
- Textos legibles.
- Estados visuales claros.
- Labels adecuados.
- No depender exclusivamente del color para comunicar estados.

ESTILO VISUAL

El resultado debe transmitir:

- Modernidad.
- Profesionalismo.
- Tecnología.
- Deporte.
- Confianza.
- Simplicidad.
- Facilidad de uso.

Evita:

- Interfaces sobrecargadas.
- Exceso de colores.
- Gradientes innecesarios.
- Sombras excesivas.
- Bordes inconsistentes.
- Tipografías arbitrarias.
- Componentes visualmente diferentes que cumplen la misma función.
- Diseño genérico de plantilla.

IMPORTANTE

No quiero simplemente cambiar colores.

Quiero que analices la interfaz como un producto completo y establezcas un lenguaje visual coherente.

Antes de implementar, identifica:

- Problemas actuales de UI.
- Inconsistencias.
- Duplicación de estilos.
- Componentes que deberían ser reutilizables.
- Tokens que deben centralizarse.
- Mejoras de jerarquía visual.
- Mejoras de spacing.
- Mejoras de tipografía.
- Mejoras de navegación visual.
- Mejoras de interacción.

Después implementa las mejoras.

ORDEN DE TRABAJO

Ejecuta el trabajo en este orden:

FASE 1 — Auditoría

Analiza el frontend actual y documenta brevemente los principales problemas visuales.

FASE 2 — Design System

Define e implementa los tokens centralizados.

FASE 3 — Componentes base

Estandariza botones, inputs, cards, typography, headers, navegación y demás componentes reutilizables.

FASE 4 — Pantallas

Aplica progresivamente el Design System a las pantallas existentes.

FASE 5 — Consistencia

Busca nuevamente:

- Colores hardcoded.
- Font sizes hardcoded.
- Spacing arbitrario.
- Border radius duplicados.
- Componentes duplicados.
- Estilos inconsistentes.

Corrígelos cuando corresponda.

FASE 6 — Validación

Verifica que:

- La aplicación compile.
- No existan errores TypeScript.
- No se hayan roto funcionalidades.
- Las rutas continúen funcionando.
- Los formularios continúen funcionando.
- La autenticación continúe funcionando.
- Las llamadas al backend no hayan sido modificadas.
- La navegación continúe funcionando.

REGLA DE ARQUITECTURA

No introduzcas complejidad innecesaria.

Reutiliza la arquitectura existente cuando sea adecuada.

No migres todo el proyecto a otra librería de UI simplemente por preferencias personales.

No cambies la tecnología actual.

No reemplaces React Native, Expo u otras tecnologías existentes.

RESULTADO FINAL

Quiero terminar con:

1. Un frontend visualmente moderno y profesional.
2. Un Design System centralizado.
3. Componentes visuales reutilizables.
4. Colores centralizados.
5. Tipografía centralizada.
6. Spacing centralizado.
7. Radios y sombras centralizados.
8. Botones estandarizados.
9. Inputs estandarizados.
10. Cards estandarizadas.
11. Navegación visual consistente.
12. Estados visuales consistentes.
13. Código sin duplicación innecesaria de estilos.
14. Ninguna modificación de lógica de negocio.

PRINCIPIO FUNDAMENTAL

Si mañana digo:

"Quiero cambiar toda la paleta de colores de Canchas"

debe ser posible hacerlo modificando principalmente un único archivo/configuración.

Si digo:

"Quiero cambiar la tipografía de toda la aplicación"

debe ser posible hacerlo modificando principalmente un único archivo/configuración.

Si digo:

"Quiero aumentar/reducir el spacing general"

debe ser posible hacerlo desde el Design System.

El Design System debe convertirse en la única fuente de verdad para la identidad visual del frontend.