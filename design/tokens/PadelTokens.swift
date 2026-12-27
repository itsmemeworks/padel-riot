// Generated from the Padel Riot app design system. Do not edit by hand.
import SwiftUI

enum PadelColour {
    static let night = Color(red: 0.0471, green: 0.0706, blue: 0.2510) // #0c1240
    static let deep = Color(red: 0.0314, green: 0.0510, blue: 0.2000) // #080d33
    static let chalk = Color(red: 0.9608, green: 0.9647, blue: 1.0000) // #f5f6ff
    static let white = Color(red: 1.0000, green: 1.0000, blue: 1.0000) // #ffffff
    static let lime = Color(red: 0.8471, green: 1.0000, blue: 0.2431) // #d8ff3e
    static let court = Color(red: 0.1294, green: 0.2824, blue: 0.9608) // #2148f5
    static let orange = Color(red: 1.0000, green: 0.3569, blue: 0.2392) // #ff5b3d
    static let skyOrange = Color(red: 1.0000, green: 0.4784, blue: 0.2706) // #ff7a45
    static let gridLow = Color(red: 0.6118, green: 0.2902, blue: 0.2706) // #9c4a45
    static let gridEven = Color(red: 0.2118, green: 0.2588, blue: 0.4980) // #36427f
    static let gridHigh = Color(red: 0.4980, green: 0.5843, blue: 0.2824) // #7f9548
    static let medalGold = Color(red: 1.0000, green: 0.7529, blue: 0.1804) // #ffc02e
    static let medalBlue = Color(red: 0.7255, green: 0.8000, blue: 1.0000) // #b9ccff
    static let lilac = Color(red: 0.7922, green: 0.7294, blue: 1.0000) // #cabaff
    static let pink = Color(red: 1.0000, green: 0.6118, blue: 0.7961) // #ff9ccb
    static let violet = Color(red: 0.4157, green: 0.2314, blue: 0.9098) // #6a3be8
    static let green = Color(red: 0.1216, green: 0.6588, blue: 0.4392) // #1fa870
    static let pairGreen = Color(red: 0.1373, green: 0.6510, blue: 0.4471) // #23a672
    static let bookedAmber = Color(red: 1.0000, green: 0.6941, blue: 0.2392) // #ffb13d
    static let mint = Color(red: 0.3333, green: 0.8863, blue: 0.6392) // #55e2a3
    static let red = Color(red: 0.7255, green: 0.1255, blue: 0.2275) // #b9203a
    static let nightRaised = Color(red: 0.1059, green: 0.1412, blue: 0.3725) // #1b245f
    static let raised = Color(red: 0.1529, green: 0.1922, blue: 0.4196) // #27316b
    static let raisedNight = Color(red: 0.1765, green: 0.2196, blue: 0.4706) // #2d3878
    static let quiet = Color(red: 0.7412, green: 0.7725, blue: 0.9098) // #bdc5e8
    static let slate = Color(red: 0.2941, green: 0.3373, blue: 0.4745) // #4b5679
    static let wellDay = Color(red: 0.8824, green: 0.9020, blue: 0.9843) // #e1e6fb
    static let raiseDay = Color(red: 0.9255, green: 0.9373, blue: 0.9922) // #eceffd
    static let lineDay = Color(red: 0.7882, green: 0.8157, blue: 0.9333) // #c9d0ee
    static let edgeDay = Color(red: 0.4353, green: 0.4824, blue: 0.6588) // #6f7ba8
    static let edgeNight = Color(red: 0.5529, green: 0.6000, blue: 0.8000) // #8d99cc
    static let wellNight = Color(red: 0.0392, green: 0.0588, blue: 0.2196) // #0a0f38
}

/// What a colour is for. Read it from the environment; never use PadelColour on a surface that changes.
struct PadelRoles {
    let sky: Color
    let ink: Color
    let inkQuiet: Color
    let headline: Color
    let panel: Color
    let onPanel: Color
    let onPanelQuiet: Color
    let raise: Color
    let well: Color
    let line: Color
    let edge: Color
    let go: Color
    let onGo: Color
    let link: Color
    let good: Color
    let bad: Color
    let win: Color
    let lose: Color

    static func dayPage() -> PadelRoles {
        PadelRoles(sky: PadelColour.chalk, ink: PadelColour.night, inkQuiet: PadelColour.slate, headline: PadelColour.night, panel: PadelColour.white, onPanel: PadelColour.night, onPanelQuiet: PadelColour.slate, raise: PadelColour.raiseDay, well: PadelColour.wellDay, line: PadelColour.lineDay, edge: PadelColour.edgeDay, go: PadelColour.night, onGo: PadelColour.lime, link: Color(red: 0.1059, green: 0.2431, blue: 0.8196), good: Color(red: 0.0196, green: 0.3804, blue: 0.2314), bad: PadelColour.red, win: PadelColour.lime, lose: PadelColour.orange)
    }

    static func dayMoment(sky: Color) -> PadelRoles {
        PadelRoles(sky: sky, ink: PadelColour.night, inkQuiet: Color(red: 0.1216, green: 0.1451, blue: 0.3333), headline: PadelColour.night, panel: PadelColour.night, onPanel: PadelColour.chalk, onPanelQuiet: PadelColour.quiet, raise: PadelColour.raised, well: PadelColour.deep, line: Color(red: 0.1725, green: 0.2157, blue: 0.4471), edge: PadelColour.edgeNight, go: PadelColour.night, onGo: PadelColour.lime, link: PadelColour.lime, good: PadelColour.mint, bad: Color(red: 1.0000, green: 0.5843, blue: 0.6000), win: PadelColour.lime, lose: PadelColour.orange)
    }

    static func night(headline: Color = PadelColour.chalk, sky: Color = PadelColour.night) -> PadelRoles {
        PadelRoles(sky: sky, ink: PadelColour.chalk, inkQuiet: PadelColour.quiet, headline: headline, panel: PadelColour.nightRaised, onPanel: PadelColour.chalk, onPanelQuiet: PadelColour.quiet, raise: PadelColour.raisedNight, well: PadelColour.wellNight, line: Color(red: 0.2078, green: 0.2510, blue: 0.5412), edge: PadelColour.edgeNight, go: PadelColour.lime, onGo: PadelColour.night, link: PadelColour.lime, good: PadelColour.mint, bad: Color(red: 1.0000, green: 0.5843, blue: 0.6000), win: PadelColour.lime, lose: PadelColour.orange)
    }
}

enum PadelMoment: String, CaseIterable {
    case find, replies, five, teams, court, draw, agree, loss, work
    var sky: Color {
        switch self {
        case .find: PadelColour.skyOrange
        case .replies: PadelColour.lilac
        case .five: PadelColour.pink
        case .teams: PadelColour.green
        case .court: PadelColour.night
        case .draw: PadelColour.violet
        case .agree: PadelColour.lime
        case .loss: PadelColour.skyOrange
        case .work: PadelColour.chalk
        }
    }
    var headlineAtNight: Color {
        switch self {
        case .find: Color(red: 1.0000, green: 0.5608, blue: 0.3804)
        case .replies: PadelColour.lilac
        case .five: PadelColour.pink
        case .teams: PadelColour.mint
        case .court: PadelColour.chalk
        case .draw: PadelColour.lilac
        case .agree: PadelColour.lime
        case .loss: Color(red: 1.0000, green: 0.5608, blue: 0.3804)
        case .work: PadelColour.chalk
        }
    }
    /// How much of the sky stays in the glass header by day, and in reveals and results. At night use PadelGlass.night.
    var glassTint: Double {
        switch self {
        case .find: 0.8
        case .replies: 0.68
        case .five: 0.68
        case .teams: 0.88
        case .court: 0.68
        case .draw: 0.88
        case .agree: 0.68
        case .loss: 0.8
        case .work: 0.68
        }
    }
}

/// The header the page scrolls behind. See “Under the glass” in design/README.md.
enum PadelGlass {
    static let night: Double = 0.68
    static let line: Double = 0.16
    static let strong: Double = 0.7
    static let solid: Double = 0.96
    static let over: CGFloat = 16
}

enum PadelSpace { static let all: [CGFloat] = [4, 8, 12, 16, 24, 32, 48, 72] }
enum PadelRadius {
    static let cell: CGFloat = 9
    static let control: CGFloat = 14
    static let button: CGFloat = 20
    static let panel: CGFloat = 24
    static let sheet: CGFloat = 32
}
enum PadelMotion {
    static let press: Double = 0.08
    static let quick: Double = 0.2
    static let settle: Double = 0.35
    static let enter: Double = 0.5
    static let splash: Double = 0.65
    static let beat: Double = 0.77
    static let coin: Double = 0.9
    static let story: Double = 4.5
    static let spring = Animation.spring(response: 0.35, dampingFraction: 0.6)
    static let settleCurve = Animation.timingCurve(0.2, 0.8, 0.2, 1, duration: enter)
    static let gravityCurve = Animation.timingCurve(0.5, 0, 0.9, 0.6, duration: enter)
}
