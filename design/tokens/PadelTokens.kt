// Generated from the Padel Riot app design system. Do not edit by hand.
// Add your own package line.
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.spring
import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

object PadelColour {
    val night = Color(0xFF0C1240)
    val deep = Color(0xFF080D33)
    val chalk = Color(0xFFF5F6FF)
    val white = Color(0xFFFFFFFF)
    val lime = Color(0xFFD8FF3E)
    val court = Color(0xFF2148F5)
    val orange = Color(0xFFFF5B3D)
    val skyOrange = Color(0xFFFF7A45)
    val gridLow = Color(0xFF9C4A45)
    val gridEven = Color(0xFF36427F)
    val gridHigh = Color(0xFF7F9548)
    val medalGold = Color(0xFFFFC02E)
    val medalBlue = Color(0xFFB9CCFF)
    val lilac = Color(0xFFCABAFF)
    val pink = Color(0xFFFF9CCB)
    val violet = Color(0xFF6A3BE8)
    val green = Color(0xFF1FA870)
    val pairGreen = Color(0xFF23A672)
    val bookedAmber = Color(0xFFFFB13D)
    val mint = Color(0xFF55E2A3)
    val red = Color(0xFFB9203A)
    val nightRaised = Color(0xFF1B245F)
    val raised = Color(0xFF27316B)
    val raisedNight = Color(0xFF2D3878)
    val quiet = Color(0xFFBDC5E8)
    val slate = Color(0xFF4B5679)
    val wellDay = Color(0xFFE1E6FB)
    val raiseDay = Color(0xFFECEFFD)
    val lineDay = Color(0xFFC9D0EE)
    val edgeDay = Color(0xFF6F7BA8)
    val edgeNight = Color(0xFF8D99CC)
    val wellNight = Color(0xFF0A0F38)
}

/** What a colour is for. Provide it with a CompositionLocal; map go/onGo to primary/onPrimary in the Material scheme. */
@Immutable
data class PadelRoles(
    val sky: Color,
    val ink: Color,
    val inkQuiet: Color,
    val headline: Color,
    val panel: Color,
    val onPanel: Color,
    val onPanelQuiet: Color,
    val raise: Color,
    val well: Color,
    val line: Color,
    val edge: Color,
    val go: Color,
    val onGo: Color,
    val link: Color,
    val good: Color,
    val bad: Color,
    val win: Color,
    val lose: Color,
)

fun dayPageRoles() = PadelRoles(
    sky = PadelColour.chalk,
    ink = PadelColour.night,
    inkQuiet = PadelColour.slate,
    headline = PadelColour.night,
    panel = PadelColour.white,
    onPanel = PadelColour.night,
    onPanelQuiet = PadelColour.slate,
    raise = PadelColour.raiseDay,
    well = PadelColour.wellDay,
    line = PadelColour.lineDay,
    edge = PadelColour.edgeDay,
    go = PadelColour.night,
    onGo = PadelColour.lime,
    link = Color(0xFF1B3ED1),
    good = Color(0xFF05613B),
    bad = PadelColour.red,
    win = PadelColour.lime,
    lose = PadelColour.orange,
)

fun dayMomentRoles(sky: Color) = PadelRoles(
    sky = sky,
    ink = PadelColour.night,
    inkQuiet = Color(0xFF1F2555),
    headline = PadelColour.night,
    panel = PadelColour.night,
    onPanel = PadelColour.chalk,
    onPanelQuiet = PadelColour.quiet,
    raise = PadelColour.raised,
    well = PadelColour.deep,
    line = Color(0xFF2C3772),
    edge = PadelColour.edgeNight,
    go = PadelColour.night,
    onGo = PadelColour.lime,
    link = PadelColour.lime,
    good = PadelColour.mint,
    bad = Color(0xFFFF9599),
    win = PadelColour.lime,
    lose = PadelColour.orange,
)

fun nightRoles(headline: Color = PadelColour.chalk, sky: Color = PadelColour.night) = PadelRoles(
    sky = sky,
    ink = PadelColour.chalk,
    inkQuiet = PadelColour.quiet,
    headline = headline,
    panel = PadelColour.nightRaised,
    onPanel = PadelColour.chalk,
    onPanelQuiet = PadelColour.quiet,
    raise = PadelColour.raisedNight,
    well = PadelColour.wellNight,
    line = Color(0xFF35408A),
    edge = PadelColour.edgeNight,
    go = PadelColour.lime,
    onGo = PadelColour.night,
    link = PadelColour.lime,
    good = PadelColour.mint,
    bad = Color(0xFFFF9599),
    win = PadelColour.lime,
    lose = PadelColour.orange,
)

/** glassTint is how much of the sky stays in the glass header by day, and in reveals and results. At night use PadelGlass.night. */
enum class PadelMoment(val sky: Color, val headlineAtNight: Color, val glassTint: Float) {
    Find(PadelColour.skyOrange, Color(0xFFFF8F61), 0.8f),
    Replies(PadelColour.lilac, PadelColour.lilac, 0.68f),
    Five(PadelColour.pink, PadelColour.pink, 0.68f),
    Teams(PadelColour.green, PadelColour.mint, 0.88f),
    Court(PadelColour.night, PadelColour.chalk, 0.68f),
    Draw(PadelColour.violet, PadelColour.lilac, 0.88f),
    Agree(PadelColour.lime, PadelColour.lime, 0.68f),
    Loss(PadelColour.skyOrange, Color(0xFFFF8F61), 0.8f),
    Work(PadelColour.chalk, PadelColour.chalk, 0.68f),
}

/** The header the page scrolls behind. See “Under the glass” in design/README.md. */
object PadelGlass {
    val blur = 12.dp
    const val saturate = 1.5f
    const val night = 0.68f
    const val line = 0.16f
    const val strong = 0.7f
    const val solid = 0.96f
    val over = 16.dp
}

object PadelSpace { val all = listOf(4.dp, 8.dp, 12.dp, 16.dp, 24.dp, 32.dp, 48.dp, 72.dp) }
object PadelRadius {
    val cell = 9.dp
    val control = 14.dp
    val button = 20.dp
    val panel = 24.dp
    val sheet = 32.dp
}
object PadelMotion {
    const val press = 80
    const val quick = 200
    const val settle = 350
    const val enter = 500
    const val splash = 650
    const val beat = 770
    const val coin = 900
    const val story = 4500
    val settleEase = CubicBezierEasing(0.2f, 0.8f, 0.2f, 1f)
    val gravityEase = CubicBezierEasing(0.5f, 0f, 0.9f, 0.6f)
    fun <T> bounce() = spring<T>(dampingRatio = 0.6f, stiffness = 400f)
}
