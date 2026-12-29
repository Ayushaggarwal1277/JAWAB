---
name: Jawab
description: A Ludo board where four shops race their answers to you
colors:
  red: "#d8282f"
  green: "#08843f"
  yellow: "#ffc50f"
  blue: "#1b57c9"
  ink: "#14162b"
  ink-soft: "#4a4d68"
  empty: "#dfe1ea"
  paper: "#ffffff"
typography:
  display:
    fontFamily: "Baloo 2, Nirmala UI, sans-serif"
    fontSize: "4.5rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Baloo 2, Nirmala UI, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Baloo 2, Nirmala UI, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Baloo 2, Nirmala UI, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 500
    lineHeight: 1.4
  label:
    fontFamily: "Baloo 2, Nirmala UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.2
rounded:
  control: "0.875rem"
  card: "1rem"
  card-wide: "1.75rem"
  round: "50%"
spacing:
  cell-phone: "36px"
  cell: "48px"
  gutter: "1rem"
  gutter-wide: "2rem"
components:
  button-go:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    height: "3.5rem"
    padding: "0.25rem 2rem 0"
  button-go-hover:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
  button-tool:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "3rem"
  button-tool-hover:
    backgroundColor: "{colors.yellow}"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0.625rem 0.875rem"
  square:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    padding: "0.5rem 0.75rem"
---

# Design System: Jawab

## Overview

**Creative North Star: "The Ludo Board"**

Both pages are the same board. On the front page it is at rest, with the request form on the home square and nothing else to do. At `/how-it-works` four sample shops play a round in the corners, and each section further down is another corner of the board, joined to the last one by a row of ruled squares.

It is flat print: solid colour, dark ink rules and white squares. The pieces do the talking. A pawn is a shop, a ringing handset is a call in progress, a crown is the suggested shop, and a dashed pawn is a shop that didn't answer.

**Key Characteristics:**

- Whole areas of board colour, never small accents on a neutral page
- White squares ruled in dark ink, filled in as answers arrive
- One rounded type family drawn for every Indian script on the page
- Only the thing that is happening moves

## Colors

Four board colours at full strength, with white and one dark ink.

### Primary

- **Board Red** (#d8282f): first seat, the closing section and the recording state. White text.
- **Board Green** (#08843f): second seat and the languages section. White text.
- **Board Blue** (#1b57c9): third seat and the sample call section. White text.
- **Board Yellow** (#ffc50f): fourth seat, the steps section, hover and the chosen item. Ink text only.

### Neutral

- **Ink** (#14162b): text, every rule and border, and the main button.
- **Soft Ink** (#4a4d68): labels, placeholders and disabled controls.
- **Empty** (#dfe1ea): the diagonal lines of a square with no answer.
- **Paper** (#ffffff): squares, cards and the page.

### Named Rules

**The Seat Rule.** A shop keeps one colour from the picker to its answers. Seats are given in calling order: red, green, blue, yellow, then round again.

**The Four Colours Rule.** Nothing outside the four board colours, white and ink. Paler lanes are a seat colour thinned with white.

**The Empty Square Rule.** A missing answer is drawn with diagonal lines and says "Not given". It is never left blank or guessed.

## Typography

**Display, Body and Label Font:** Baloo 2, with its sister fonts for Bengali, Tamil, Telugu, Kannada, Malayalam, Gujarati, Punjabi, Odia and Urdu, then Nirmala UI and sans-serif. Rounded and heavy in headings, plain and open at reading size.

### Hierarchy

- **Display** (800, 4.5rem, 1, -0.02em; 2.5rem on phones): section headings. The first headline runs from 2.125rem on phones to 4.125rem on tall screens.
- **Headline** (800, 2.25rem, 1.05, -0.01em): headings around a real request.
- **Title** (700, 1.375rem, 1.2): shop names and answers.
- **Body** (500, 1.125rem, 1.4): reading text, held to between 48 and 65 characters.
- **Label** (500, 1rem, 1.2): the small name above an answer.

### Named Rules

**The Own Script Rule.** Every language is drawn by its own Baloo font. Automatic Arial stand-ins stay switched off, because Arial has Urdu letters and would be used for them.

## Layout

The first screen of each page is a grid of four corners, four lanes and a centre square that overlaps the corners by 96px from 75rem up. On smaller screens the sample round stacks: two corners, the middle, two corners. The front page keeps only the four colours behind the form, so the form comes first.

The front page shows one step at a time. Each step replaces the one before it and starts at the top of the page. Squares are 36px on phones and 48px on wider screens, and ruled areas are drawn from that size.

Sections are full-width colour with a 76rem column inside. Side gutters are 1rem on phones and 2rem from 48rem. Layout changes at 40rem, 48rem, 62rem and 75rem; at 84rem and 105rem only sizes grow.

## Elevation & Depth

No shadows. Depth comes from overlap: the form sits over the corners, and pawns stand taller than their squares. The one white ring (`0 0 0 3px #fff`) belongs to the keyboard focus outline.

## Shapes

Board areas and squares have hard corners. Things you touch or read as an object are rounded: controls at 0.875rem, small cards and speech at 1rem, corner cards at 1.75rem. Outer borders are 3px ink, and rules between squares are 2px. The home frame is a thick border in the four colours, joined at 45 degrees.

## Components

### Buttons

Heavy and plain, like a printed label.

- **Main** (`.go`): ink with white text, at least 3.5rem tall. Yellow on hover, shrinks to 98% when pressed, soft ink when disabled. One per view.
- **Tool** (`.mic-button`, `.locate`): white with a 3px ink border and an icon. Yellow on hover, red while recording.
- **Link** (`.link`): bold with a 2px underline that thickens to 4px on hover.

### Inputs

White, 3px ink border and a red caret. Read-only turns pale grey. Problems appear as a bold sentence beside the control, never as colour alone.

### Navigation

One bar on both pages: the name on red, a middle row, and a link to the other page. On the front page the middle row is the trail. On `/how-it-works` it links to that page's sections.

### Trail

Four squares: Ask, Pick, Calls, Answer. The current one is yellow and holds a pawn, finished ones have a tick, and none of them can be clicked.

### Speaking and place

Speak is the larger tool, with its microphone on a red disc. Beside it are the PIN code box and "Use my location", joined by "or", because one of them is needed.

### Who to ring

One ruled list on the Pick step, above the shops: Nobody, My phone, These shops. The chosen row turns yellow and is the only one that shows its boxes, so a passcode can't go into the wrong one. The main button names what will happen: Start practice run, Ring my phone, or Call these 4 shops. That button is always in view, so beside it a link, "Ring a real phone instead", leads to the choice from anywhere on the page.

### Sample corners

Only at `/how-it-works`. They are a picture, not controls: no links, no hover, and "Sample shop" on every card. The middle square says in words what is happening, with a button to pause.

### Example requests

Three small tools under Find shops that fill in the sentence and its PIN code.

### Lanes

A coloured head with the shop's name and state, then four squares. While the phone rings, the pawn stands on the first square. When the shop answers, the squares become its answers.

### Pawns

The signature piece, drawn as SVG in the seat's colour with an ink outline. Solid is a shop in play, crowned is the best fit, dashed is no answer.

### Home frame

Marks the most important thing on screen: the form, the best fit, and the last invitation.

## Do's and Don'ts

### Do:

- **Do** give each new section one whole board colour and open it with a row of squares.
- **Do** put ink text on yellow and white text on red, green and blue.
- **Do** say in words whenever a call or a shop is made up.
- **Do** show the finished state at once when someone asks for less motion.

### Don't:

- **Don't** put anything playing or clickable beside the form. A visitor clicked the sample first and missed the form.
- **Don't** use gradients, glows or shadows to lift things. Overlap them instead.
- **Don't** put white text on yellow.
- **Don't** colour a shop differently in two places.
- **Don't** move anything that isn't happening now.
