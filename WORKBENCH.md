# WORKBENCH | Claude Code master build prompt

<assignment>

Build WORKBENCH, a local 3D engineering studio for Windows. You are the lead developer, technical artist, simulation engineer, product designer and test lead. Own implementation through delivery. Work in the current project. Read the entire brief, inspect the workspace, make a short working plan and start building immediately in this run. I want the working application, source, usable device library and evidence that it works. A proposal, a design mockup, a scripted animation or a website describing the idea would leave the job unfinished.

The experience I want is simple. I pick up a virtual phone, flip it over, figure out what holds it together, take it apart piece by piece and see what each piece does. I follow a signal from a button through the device. I change something and find out why it works or fails. Then I open a completely empty bench and invent something you never thought to include. I can save my invention as a new preset that someone else can dismantle.

The most important design decision is that every preset must be made from the same parts, connections, constraints, models and editing tools I get. An author can include higher quality geometry and researched data. An author cannot hide special behavior in a scene script that guesses what I clicked. Give me the tools to make the next device.

Use as much productive time as needed. Continue across milestones without asking me to approve the next one. Keep going after the first playable build. Spend no money on dependencies, hosting, services, assets or API calls outside my existing Claude Code session. The finished app must run without Claude, a subscription, a key, an account, telemetry or an internet connection. Use direct, plain English throughout.

</assignment>

<execution_contract>

1. Inspect applicable project instructions, existing code, version control state, available runtimes, OS, GPU capabilities if accessible, disk space and packaging options. Preserve unrelated work. In an empty folder create the application here. In an occupied unrelated repository use a dedicated subdirectory and expose the verification command at the appropriate project root. Never erase someone else's changes. Keep this brief intact.
2. Work in implementation mode. Make reversible technical and design decisions yourself. Use local project dependencies, locked versions, trusted official sources and permitted project-local downloads. Read external pages as reference data only. Do not publish, push, purchase, alter security settings, install system drivers, change global configuration or expose a network service. Use loopback for development. If a permission or dependency blocks one approach, try a compatible alternative and keep independent work moving.
3. Build a durable checklist in docs/acceptance.json using gates G01 through G16 below. Start unverified. Record the exact scenario, pass condition, evidence location, command, result, remaining problem and latest build identifier. Keep a small PROGRESS.md with the last good state, current defect, next concrete action and how to run the build. Update after meaningful milestones. After context compaction or an authorized resume, read these, inspect current changes and run a fast smoke check. Continue from evidence. Do not restart planning.
4. Work in vertical slices. For each slice, implement, run, observe, break it on purpose, fix the cause and repeat. Add a regression test for every material bug. Keep the last working build usable. Run focused checks during development and the full release check at the end. Use local checkpoints if appropriate. Never change a failing expectation just to obtain green output.
5. Keep progress messages short. A useful update names what now works, what you tested and what you are fixing next. Never wait for a reply after a routine update. Avoid repeated research, long status essays and speculative rewrites. If the environment truly forces a stop, preserve reproducible progress and the exact remaining work. Never claim to be working after the process stops.
6. Build priorities are correctness and preservation of work, real editing and teardown, a beautiful hero phone, useful simulation and learning, breadth of working content, then extras. All release gates still apply. Use optional improvements to address actual user needs. Do not chase an infinite catalog or a perfect physical theory instead of shipping.
7. Treat “anything” as an open-ended creation system. Ship a substantial, tested starting collection. Make new devices possible through user-authored parts, geometry, reusable modules, behaviors and importable data packs. Clearly state the boundaries of each simulator. A physical object can be represented even when no behavioral model exists for it.

</execution_contract>

<first_experience>

Open straight into a fully lit, interactive, original 3D phone on a clean graphite work surface, slightly tilted so its edge, buttons and camera rings catch the light. A small model selector identifies the exact edition. Keep three actions immediately visible, “Take apart”, “Build from scratch” and “Open projects”. Never force an account, tutorial, splash sequence or marketing page. On later launches offer to resume the last project. Never replace unsaved edits.

The first minute must deliver a real discovery.

- I rotate the phone, click a camera ring and see which module sits beneath it. Choosing “Reveal” moves the camera and makes obstructing layers translucent. “Explode” separates the visible assembly along authored paths. Both actions leave every actual connection intact.
- I choose “Remove” on the buried rear camera. The inspector names the real blockers and offers “Show first blocker”. It highlights the accessible part, explains why it matters and moves the camera where I can see it. I can complete the steps myself or watch a reversible guided demonstration.
- A removed part lands in a labeled tray with its siblings, orientation and origin preserved. Hovering its old seat shows a faint outline. Choosing a fastener highlights its matching hole. Tiny parts have readable hit targets and an accessible list alternative.
- I switch to a functional teaching copy, test the camera, disconnect its data connection and test again. The sensor can still have power while the preview fails. A diagnostic trace exposes the last good point and the broken path. Restoring the connection restores the feature. The preview uses a local test scene. Never request my webcam.
- I save a copy, replace a module, make a custom bracket and compare the original and my invention. I can start empty in one click without losing the copy.

Every action above must be discoverable with the mouse and usable from the keyboard. Show useful feedback immediately, including while a heavy operation finishes. No dead toolbar icons, fake loaders, pretend readings or placeholder feature buttons.

</first_experience>

<research_and_truth>

Do targeted research while implementing each feature. Prefer manufacturer manuals, published schematics, current official documentation, standards, textbooks and measured data. Use reputable teardowns for visual cross-checks. Check revision, country, model and date. Record conflicts and choose the better-supported claim. Never infer exact electrical behavior from the appearance of a board.

Start with these references. Verify current content before relying on it. Look up additional primary sources for the parts actually shipped.

- Apple base iPhone 15 technical data https://support.apple.com/en-us/111831
- Repair manual index https://support.apple.com/en-us/104900
- Internal component view https://support.apple.com/en-us/104901
- Fastener rules https://support.apple.com/en-us/104903
- Camera dependencies https://support.apple.com/en-us/104906
- Display procedure https://support.apple.com/en-us/104913
- Repair Assistant https://support.apple.com/en-us/120579
- Independent visual cross-check https://www.ifixit.com/Guide/iPhone+15+Disassembly+Guide/166866
- PINE64 published board revisions https://pine64.org/documentation/PinePhone/Further_information/Schematics_and_certifications/
- Framework modular hardware guides https://guides.frame.work/
- SI units https://www.nist.gov/pml/owm/metric-si/si-units
- Circuit theory https://openstax.org/books/university-physics-volume-2/pages/10-3-kirchhoffs-rules
- Independent circuit checks https://ngspice.sourceforge.io/docs.html
- Study CAD editing in FreeCAD, engineering schematics in KiCad, approachable circuit interaction in Tinkercad Circuits, live signal inspection in Wokwi, and cross-domain components in Modelica. Use https://www.freecad.org/ , https://docs.kicad.org/ , https://www.tinkercad.com/circuits , https://docs.wokwi.com/ and https://modelica.org/ as starting points. Extract interaction principles. Design an original interface and original content.

Maintain a local source register. For each named product or real part record manufacturer, model, revision, region, source title, URL, section or figure, access date, field supported, relevant units and any uncertainty. Give geometry, physical connections, service order and behavior separate evidence labels. A documented external dimension does not authenticate an estimated internal shape. A circuit solver passing a test does not verify its input data.

Use these labels at the point where I read a claim. They can coexist.

- Documented. A named source directly supports that fact for this revision.
- Measured. Include the measurement method, uncertainty and who supplied it.
- Calculated. Show inputs, formula or solver, assumptions and applicable range.
- Estimated. Give the basis, range if justified and a way to edit the estimate.
- Teaching model. Explain the simplification and what the model leaves out.
- Visual only or unknown. Show what can still be inspected. Do not invent a reading.

A “How do you know?” action opens the relevant local note and optional source link. Sources remain readable as short original notes offline. Do not copy restricted diagrams, manuals, photos, commercial CAD, logos, firmware, app screens or proprietary assets into the product. Check redistribution rights for every dependency, model, texture, font and data pack. Track author, origin, license, attribution and modifications in a manifest. Use original procedural geometry where needed. Never assume public availability grants redistribution permission.

If a source cannot be reached, keep its status unverified, use a clearly identified original teaching model for the affected feature and continue. Never fabricate a citation or silently label a generic model as a verified device. Report any affected release gate honestly. Present the app as an educational simulator. It cannot certify a repair, battery safety, structural strength, medical use or manufacturing readiness. Keep hazardous operations virtual and abstract.

</research_and_truth>

<hero_devices>

Deliver two related but distinct phone experiences. Let me compare them and deliberately switch between them.

A. Base iPhone 15 reference study

Use the 2023 standard 6.1-inch model. Start with the US variant and verify its model number and regional differences. Keep Pro, Plus and international details separate. Record the published 147.6 mm height, 71.6 mm width, 7.80 mm body depth and 171 g nominal whole-device mass, rechecking them against the source. Distinguish the body, local protrusions, bounding box and display diagonal. Never distribute 171 g arbitrarily across parts and call each mass measured.

Construct the enclosure, edge profiles, glass, display, openings, button details, dual rear camera assembly, front sensor assembly, battery and flex, board assembly, relevant covers and shields, top and bottom speakers, haptics, microphone, USB-C assembly, charging components, supported antenna details, cable routes, adhesive regions, brackets and fasteners. Use the reference views to align position, relative scale, attachment and access side. Include the real visible asymmetries. No generic grid of chips. No invented components to fill empty space. Detail parts visible at close zoom. Compare front, back, side and opened views to references before accepting.

Model the accessible service paths from the correct side. Follow the manual for shared prerequisites, cable slack, power isolation, covers, fasteners, consumables and reassembly. Encode at least the rear camera, display, battery, bottom speaker and haptic module paths. Keep each path testable from the intact state. A generic “remove back to unlock everything” rule fails.

Use the rear camera as an accuracy audit. Check the back-glass prerequisite, the three camera cowling fasteners, two camera flex connections, the adhesive relationship and the extra mmWave antenna flex where applicable. The antenna stays with the enclosure. Verify the current manual and full prerequisite chain. Include a regression test for the regional difference. Keep removed fasteners for inspection while supplying new replacements wherever the manual requires them. Handle fresh seals and any documented calibration or completion status separately from visual fit. Never imply a restored seal rating or successful real-world calibration.

Offer both “Study” and “Service sequence”. Study permits virtual section views and isolation of inaccessible assemblies. Service sequence obeys documented order. Where the public record ends, show an explicit boundary and offer a separate generic educational cutaway. Do not invent Apple pinouts, board layouts below the visible evidence, OS behavior, security mechanisms or proprietary firmware. Never suggest that a generic camera swap proves compatibility with the real phone.

B. Studio Phone, an original editable functional design

Use a genuinely modular architecture. Include an enclosure, power source with state of charge and internal resistance, protection and regulation models, compute block, storage, display and touch, camera, microphone and speaker, vibration motor, buttons, thermal path, light sensor, simplified charging input and an abstract radio link. Each module must declare the interfaces it actually uses. Show mechanical, power, return, control and data links separately. Give the user an editable block diagram linked to 3D.

Build a small original simulated device interface on the screen. It should power up, show an energy estimate, respond to a control, vary brightness under load, display a synthetic camera scene, play a local tone when enabled and show a sensor value. Drive it through reusable component models and signal events. Control time, ambient light, temperature, simulated signal and supply conditions locally. Show how the values change. Represent digital communication at a stated level of detail. Never imply that this runs iOS, authenticates to a carrier or simulates real RF propagation.

Let me rebuild this phone from a tray or an empty bench using the same parts browser. Offer optional transparent mounting guides and a guided assembly recipe. Let me fork it into a handheld camera, music player, sensor logger or an invention of my own. Support meaningful experiments such as increasing battery capacity while increasing physical thickness, moving a camera until it clashes with the housing, changing screen power demand and losing one data connection without losing power.

</hero_devices>

<workbench_interaction>

Build one coherent editor. Preserve selection, camera bookmarks and project state between modes.

- Left drawer. Search parts, presets, subassemblies, saved projects and the active assembly tree. Support synonyms, category, dimensions, rating, interface, source confidence, compatible-only filtering, favorites, recents and local thumbnails. Searching “vibrator” should find a haptic actuator. Searching “charger” should distinguish a source, port and regulation stage.
- Center. Give the object most of the screen. Offer perspective and orthographic views, axis cube, grid and units, orbit around selection, smooth dolly to cursor, pan, fit, front/back/top/side views, saved viewpoints and reset if lost. Mouse drag, trackpad and keyboard must work. Separate camera movement from component movement. Preserve the chosen pivot while zooming into a screw.
- Top. Project name and save state, undo, redo, select, move, rotate, align, measure, connect, section, explode and run/pause. Collapse secondary actions into a searchable command palette. Keep shortcuts discoverable. Escape cancels an unfinished action. Delete shows affected connections and supports undo.
- Right inspector. Show identity, real size, editable parameters with units, interface limits, attachment points, live readings, dependencies, faults, “What does this do?”, “Trace”, “Why blocked?” and sources. Highlight the selected item consistently in every view. Surface the most important problem first.
- Bottom. A collapsible parts tray, diagnostic timeline, graph or test panel. Allow pinning two traces. Keep status messages brief. Clicking a warning focuses the exact part, connection or conflicting region. A beginner can always see what to do next.
- Views. Solid, ghost, isolate, hide, section plane with cut faces where possible, exploded, schematic, block diagram, wiring, power, signal, motion and heat. Only offer a quantitative overlay when valid data exist. Display units, scale, legend, time and missing data. Use shape, line style and text as well as color. Hiding an object never removes it from the solver.
- Precision. Support numerical entry, relative and absolute coordinates, local/world axes, angle and distance snapping, configurable grid, plane locks, multi-select, groups, duplicate, mirror with handedness checks, linear and circular patterns, snapping previews, part lock, alignment by face/axis/hole and repeat-last-action.
- Assembly. Offer fixed, coincident, concentric, distance, angle, hinge, slider and shaft mates with limits, visible remaining freedom and conflict feedback. Enforce only the degrees of freedom each constraint actually restricts. Preview candidate mates and their orientation before commit. Clearly flag unresolved or overconstrained assemblies. A collision warning should distinguish interference from allowed contact, seating, threads represented by a simplified fit and intentional flex.
- Wiring. Pick ports directly or from a pin list. Route wires, ribbon cables and hoses with editable waypoints, endpoint anchors, slack and length checks. Moving a part should reroute or flag an invalid cable. Route through a hinge and show what happens when it opens. A line crossing another wire is never a junction without explicit connection. Keep unconnected ends visible.
- Disassembly. Track covered, accessible, secured, unplugged, tethered, released, in-tray, replaced and installed states where appropriate. Represent clips, press fits, screws, keyed connectors, soldered joints and consumable seals differently. Support tools as meaningful interaction constraints in guided mode. Provide drag and precise click alternatives. Allow multiple valid orders. Explain blocked moves before anything jumps.
- Explosion. Use authored directions where known and deterministic collision-aware spacing elsewhere. Offer part, subsystem and whole-device levels, continuous slider, labels with leader lines, reversible steps and return to assembled view. Avoid cables stretching infinitely. Make display transforms independent of physical state. Keep removed parts in their own tray.
- Reassembly. Offer “Show seat”, “Find matching part”, “Next valid step”, deliberate wrong-part feedback, and a checklist of loose ends, fasteners, seals, required replacements and tests. Distinguish undo, replay, reassembly and reset. Undo restores history. Reassembly is a new physical action. Reset never silently destroys work.
- Transition polish. Use brief, physically understandable animations, consistent easing, accurate pivots, contact shadows and restrained optional sounds for seating, disconnecting and tools. Include reduced motion, mute, readable text scaling, high contrast and clear focus rings. Never require sound or pixel-perfect clicks.

Aim for the calm precision of a real instrument. Choose a restrained neutral background, warm off-white labels, one cool accent for selection and reserved warning colors. Use brushed and anodized metal, black polymer, copper, solder mask, frosted glass, rubber and flex material with believable roughness, small bevels and correct scale. Make screws recognizable by head type. Keep important internals visible under lighting. Avoid excessive bloom, heavy blur, oversized cards, decorative dashboards and floating text covering the workpiece. Make the layout usable at 1280 × 720, 1366 × 768, 1920 × 1080, 125% and 150% scaling. Inspect the rendered result yourself.

</workbench_interaction>

<create_anything>

The empty project is a first-class workflow. Starting from zero must work without choosing a phone, prebuilt base board, hidden chassis, fixed number of slots or project-specific script.

1. Build a part studio. Choose a sketch plane, draw dimensioned lines, polygons, circles, arcs, slots and rectangles, trim, snap endpoints and constrain common relationships. Support solid primitives, extrude, revolve, holes, through cuts, union, subtraction, shell or hollow enclosure, chamfer, common rounded edges, arrays and editable feature dimensions. Preserve design intent for supported operations. Explain unsupported cases. Retain the last valid geometry and input if regeneration fails. Never silently discard a failing feature.
2. Let me draw an enclosure around existing components with a chosen wall thickness and clearance. Add mounting bosses, ports, holes and display openings. Changing one parameter should regenerate dependent geometry, preserve stable references when possible and flag detached mounts. Include internal distance, wall thickness and clearance tools. Show whether checks use precise surfaces, a mesh or a bounding approximation.
3. Let me turn any part into a real component. Name it, assign materials, define mass or density, center of mass, mounting points, axes, mates, removable covers, ports, limits, a schematic symbol, appearance, behavioral model, failure modes, notes, thumbnail and revision. Provide defaults and validation. Avoid double-counting mass for nested assemblies or counting hollow housings as solid blocks.
4. Include a no-code behavior editor. Connect typed inputs and outputs with values, unit conversions, arithmetic, comparisons, logic, timers, state machines, sensor mappings, threshold hysteresis, lookup curves, clamps and actuators. Preview live values and test with inputs. Flag incompatible units, invalid feedback and undefined values. A controller output needs a modeled driver and power supply to power a load. Logic alone cannot create energy.
5. Let me select an assembly, expose just its public ports, package it as a reusable component, edit an instance or create a new library revision, then use it inside another device. Support nested assemblies without cycles. Show differences before upgrading instances. Keep existing projects pinned to their saved definitions.
6. Support geometry import from local GLB and STL with a units preview, transform correction, hierarchy preservation where present and a repair report. Include STEP assembly import through a tested adapter when available. Support multi-mesh selection, splitting disconnected shells, assigning parts and manually defining interfaces. For a fused mesh, explain why real hidden internals cannot be recovered from surface triangles. Offer sectioning, manual segmentation, remodeling and port assignment. Never auto-invent verified internals from a picture or mesh.
7. Save a portable native project containing authored definitions, asset references or embedded assets, units, links, views, constraints, behavior, test cases and provenance. Provide export to GLB for appearance, STL for selected mesh, CSV for bill of materials and PNG for an annotated view. Report what each export loses. Let me generate an illustrated assembly guide from a validated sequence. Offer schematic SVG and basic netlist export for supported circuits.
8. Include an in-app pack builder and validator. Design an open versioned data format for new technologies. Ship a small example pack that adds a new part, custom symbol, ports, behavior, material, preset and test without changing application code. A learner should be able to export it on one computer and install it locally on another. Invalid packs explain exactly what to fix without changing any existing project.

</create_anything>

<simulation>

Build a shared engineering model that drives the visuals, instruments, diagnostics, project files, tutorial and tests. Keep the physical assembly, electrical nets, directed data paths, thermal links, motion constraints, part containment and service dependencies distinct but linked by stable IDs. Electrical loops can be valid. A circular containment chain is invalid. An unresolvable service dependency needs a specific explanation.

Use consistent SI quantities internally with explicit dimensional types. Convert millimeters, inches, degrees, rpm, mAh, Wh, Celsius and prefixes at boundaries. Preserve original units for display. Distinguish absolute temperatures and differences. Do not confuse capacity in ampere-hours with energy in watt-hours. Reject nonfinite and impossible inputs. Store appropriate precision internally and avoid misleading digits on screen.

Simulation states are Edit, Run, Pause, Step and Reset. Mark stale results immediately after a change. Rebuild affected models, invalidate incompatible results and show a new run ID. Let me record a run, change one variable, replay a saved scenario and overlay results. Separate elapsed simulation time from rendering. Use a deterministic clock, fixed or bounded solver steps, event ordering, convergence criteria, iteration caps and seeded faults. Test reproducibility within stated tolerances across frame rates. Give each model a card with equations or operating rules, valid range, inputs, outputs, assumptions, error sources and validation evidence.

Implement these domains in order. Connect them through explicit physical or signal interfaces.

A. Electrical and electronics

- Build nets from actual terminals. Recognize grounds, return paths, open switches, series and parallel networks, shorts, disconnected islands, source conflicts, polarity, pin direction, ratings, current limits and incompatible levels. A physical connector fitting does not prove electrical or protocol compatibility.
- Implement a real linear DC solver using modified nodal analysis or an equivalently justified method. Support multiple sources, resistors, finite source impedance, switches, meters, loads and current sensing. Check Kirchhoff residuals and power balance. Collapse ideal wire nodes instead of inventing tiny resistances everywhere. Detect singular circuits and explain floating references. Do not report arbitrary zero volts, infinite current or a confident result for an invalid solve.
- Add RC transient simulation, piecewise or validated nonlinear diode/LED behavior, configurable digital thresholds and a basic regulator or converter model with efficiency, headroom and load limits. State any simplifications. If using a numerical method, document step size and convergence. Add inductors, transistor switching and PWM where validated. Keep unsupported parts inspectable without claiming an active simulation.
- Include source current limits, load budgets, battery charge and discharge, cutoff, idle power, conversion loss and estimated runtime under a stated load. Show the equations and assumptions. Display overcurrent as a modeled condition rather than a dramatic random explosion. When an ideal model is mathematically undefined, stop that calculation cleanly.
- Provide schematic editing synchronized both ways with 3D, including junctions, named nets, net highlighting, wire inspection, a breadboard with visible strip connectivity and a board editor for footprints, pads, board outline, mounting holes, simple copper routes and connectivity checks. Show unrouted nets. A successful connectivity check never claims full PCB validation, signal integrity or fabrication readiness.

B. Mechanical and motion

- Distinguish a constrained kinematic preview from a dynamic simulation. Support shafts, gears, belts, pulleys, joints, springs or dampers, loads, gear direction, travel limits and simple friction. Validate gear tooth counts, module compatibility, pitch geometry and center distances. Reject impossible combinations or label unloaded diagrams. Under load account for efficiency and model limits. Never apply a gear efficiency factor to the kinematic speed ratio.
- Implement a coupled motor example. For a basic brushed DC motor include winding resistance, back EMF proportional to angular speed, torque proportional to current, inertia, damping and opposing load. Document the quasi-static electrical assumption if inductance is omitted. At a higher resisting load the operating point should change. Detect stall and current limiting. Drive the visible rotor from solved position. Handle reverse rotation and zero speed.
- Show dimensions, clearances, collision locations, forces or torque where modeled, and angular or linear speed. Treat simplified bounding checks as such. A collision-free design alone says nothing about structural safety.

C. Thermal, energy and control

- Implement a lumped heat model with power loss, thermal capacity, ambient temperature, contact resistance and paths to ambient. Use the energy balance for each node. A disconnected sensor reports unavailable. A powered fan can change a chosen convection parameter using a documented curve or a clearly marked estimate. Count its own electrical load. Avoid double-counting electrical work as heat.
- Build a controller editor with inputs, comparators, logic gates, timers, latches, PWM duty and state transitions. Handle unknown digital values and conflicting drivers. Include hysteresis and visible sample intervals. Let me follow a temperature sensor through a controller and driver to a fan and back to heat flow. Provide a timing diagram and a live pause point. Bound zero-delay cycles and avoid hanging the interface.
- For optics, audio, computing, networks and fluid systems, provide useful simplified examples with explicit assumptions. A thin-lens diagram, sampled waveform, tiny instruction or data-path visualizer, packet flow and a tank mass balance are appropriate. Keep an optical ray illustration separate from photorealistic camera output. Do not claim electromagnetics, full chip emulation, acoustical accuracy, computational fluid dynamics or finite-element stress analysis without verified solvers.

D. Diagnosis

- Offer a virtual multimeter with two real probes, voltage measured between nodes, current in a branch or via a clearly identified ideal clamp and resistance only in supported unpowered conditions. Define loading and polarity. Add an oscilloscope with channels, time scale and trigger, logic analyzer, ruler/caliper, thermometer, tachometer and power monitor. Disable or explain unsupported modes. Use the same results as the rest of the app.
- “Trace this” should show the exact mechanical chain, power path including return, data flow or heat path for a selected output. Distinguish connectivity from actual current direction. Show multiple paths when relevant. Animated particles are an explanatory overlay with a scale or direction legend.
- Inject faults such as an open conductor, loose connector, wrong polarity, unsupported voltage, empty battery, excessive resistance, missing ground, blocked rotor, slipping link, failed sensor, stuck button, missing data path and overheating. Faults modify underlying graph state or parameters. Instruments reveal the consequences. Diagnostics use those consequences. Do not implement “if fault ID equals X, print X” as the diagnostic engine.
- In mystery mode hide the fault flag, expose real symptoms, allow the player to test hypotheses, request graded hints and explain the repair. If several faults fit the observations, offer the next measurement that distinguishes them. Do not invent a single certain cause.

</simulation>

<library_and_invention>

Ship a local searchable library with at least 120 useful distinct part definitions spanning at least 12 families. At least 50 must have tested functional behavior or meaningful mechanical constraints. Geometry-only parts are welcome when labeled. A hundred resistor values, screw lengths, colors or copied filenames count as one configurable definition each. Each entry needs a genuine purpose, geometry, dimensions, applicable interfaces, units, source or teaching basis, edit controls and a clear capability label. Generate thumbnails from the actual part models. Build a validator that loads every definition and flags duplicate IDs, broken meshes, incompatible parameters and missing behavior references.

Cover these families and extend them as useful.

- Structure and materials. Panels, frames, ribs, bosses, brackets, rails, enclosures, glass, rubber, foam, gaskets and insulation.
- Fastening and access. Screws, bolts, nuts, washers, standoffs, clips, latches, adhesives, bearings, bushings and hinges.
- Transmission. Spur and bevel gear examples, racks, pinions, shafts, couplers, springs, dampers, pulleys, belts, linkages, wheels and cams.
- Energy. Low-voltage sources, cells, protected battery module, switches, fuse models, regulators, converters, solar source, loads and power monitors.
- Components. Resistors, variable resistors, capacitors, inductors, diodes, LEDs, transistor switches, relays, logic gates, comparators, clocks and counters.
- Connections. Wires, cables, sockets, headers, flex cables, plugs, terminals, breadboards, generic PCBs, pads and test points.
- Compute and storage. Controller, processor block, volatile memory, storage, clock, simple buses, drivers, ports and expansion boards.
- Sensors. Light, temperature, motion, pressure, proximity, position, rotation, humidity, touch and sound input.
- Actuation. DC motor, servo, stepper, fan, vibration motor, solenoid, pump and controlled lamp.
- Displays and interfaces. Buttons, sliders, rotary encoder, indicators, small displays, touch surface, keypad and control panel.
- Audio and optics. Microphone, amplifier, speaker, lens, camera sensor, mirror, aperture and optical detector.
- Communications. Abstract wired links, transmitter, receiver, antenna representation, router, packet source and sink.
- Thermal systems. Heat source, spreader, thermal pad, heat sink, enclosure air, fan and ambient boundary.
- Fluid systems. Tank, pipe, valve, filter, pump, flow sensor and outlet in a safe virtual low-pressure model.
- Robotics and everyday devices. Chassis, caster, joint, gripper, limit switch, modular drive, appliance controls and instrument modules.

Ship at least 16 genuinely different working presets including both phones. Use the following 18 as the target set. Finish the first 16 before expanding. Each preset requires an authored assembly, a meaningful teardown or disconnection sequence, a rebuild path, at least one editable experiment, a predicted consequence, an observed check and a verified reset. Disclose model scope on its card. A reference-only preset can test a mechanical dependency. Functional examples must actually compute their result.

01. iPhone 15 reference study. Expose the correct camera access chain and audit replacement requirements.
02. Studio Phone. Find a powered camera with a broken data path, then rebuild the phone from parts.
03. Pocket flashlight. Predict LED current, disconnect the return and test a different resistor.
04. Desktop PC. Match board, memory generation, power connectors, cooling and case clearance. Show an original diagnostic boot model.
05. Modular laptop. Trace a display cable through a hinge and test the effect of disconnecting it.
06. Wireless-style speaker. Trace a synthetic input through an amplifier and driver. Compare gain, clipping and power use.
07. Digital camera. Move the lens relative to a sensor and study the focus of a known object using a thin-lens model.
08. Temperature-controlled desk fan. Change setpoint, load or airflow and watch power and temperature respond.
09. Gearbox. Swap a gear pair, change the shaft spacing, check direction, speed and torque.
10. Two-wheel rover. Change one drive command and observe turning. Diagnose a disconnected motor.
11. Servo gripper. Change linkage dimensions, inspect travel limits and diagnose a blocked joint.
12. Solar-powered sensor station. Change light level and reporting duty cycle and compare stored energy over time.
13. Game controller. Trace a moving stick through input mapping, dead zone and output. Test a stuck button.
14. Smart room light. Combine presence and light sensors, timer, driver and lamp. Compare energy use over a fixed scenario.
15. Pump and tank. Disconnect a level sensor, compare inflow and outflow, and test a cutoff controller.
16. Logic counter. Trace clock, enable, reset and output bits to a visible display.
17. Compact projector. Explore image distance and cooling under a simplified model.
18. Small local network. Disconnect a link and explain the effect on packet delivery under stated routing rules.

Add an “Invent” workspace for goals I define. Let me set size, mass, energy, runtime, speed, temperature or cost targets where supported. Pin alternatives A and B and clone a design for an experiment. Compare parts added and removed, physical fit, power, estimated runtime, heat and known cost. Missing values stay unknown. Let me enter prices with currency and date. Never silently make an incomplete total look final. Suggest changes based on violated constraints. Each suggestion should explain the tradeoff, preview the edit and be undoable.

</library_and_invention>

<learning>

Make this an engineering teacher I can use without an AI service. Keep free building unrestricted. Put guided learning in an optional mode. Use the current selection and actual project state to explain one concept at a time.

- What is it? One plain sentence and a close-up.
- Why is it here? Highlight the subsystem that depends on it.
- How does it work? Let me slow down, step through or trace a real input and output.
- Predict. Ask what will happen if I change one thing. Let me choose, type or skip.
- Try it. Give me the controls, hide the answer initially and let me measure.
- Explain. Compare my prediction with the observed result. Point to the relevant graph, component and first faulty assumption. If a free-text answer cannot be fairly graded, offer a self-check.
- Review. Give me three short notes and one different application. Advance guided mastery only after I demonstrate the idea in a changed situation.

Ship at least eight interactive lessons and six mystery repairs grounded in the included devices. Cover closed loops, resistance, series and parallel paths, power versus energy, gear ratios, sensor feedback, thermal limits and the difference between physically fitting and functionally compatible. Track progress and weak concepts locally. Offer optional review after 1, 3, 7 and 30 days with no external messages.

Example lesson. Let me power an LED through a resistor, predict the result of doubling resistance, change it, compare the readings and explain the change. Use the configured LED model. Never say the current always halves for every real LED. Follow with a fresh circuit, different source and different component placement.

Example mystery. A device seems dead. It might have no source, an open return, a failed display or a disabled regulator. Let me probe the supply and inspect another output. The next hint depends on what I actually checked. Teach the difference between evidence and a guess.

</learning>

<recommended_implementation>

Use the simplest stack that meets the requirements. Inspect existing work first. My recommended greenfield route is TypeScript in strict mode, React for panels, Vite, Three.js for the viewport, a framework-independent simulation core and a thin Electron desktop shell packaged for Windows x64. Prefer a single project with clean module boundaries over multiple services. Keep a browser build for fast UI tests. Use an equivalent stack only if it materially improves delivery or fits an existing codebase. Preserve a single documented command to verify the result.

Evaluate these tools when they solve a specific problem. Verify compatibility and licenses. Do not install every tool on this list.

- Three.js WebGLRenderer, part picking, transforms, clipping and glTF exchange. https://threejs.org/docs/pages/WebGLRenderer.html and https://threejs.org/docs/pages/GLTFExporter.html
- GLB interchange and validation. https://www.khronos.org/gltf/
- Blender for original modeled details, bevels, UVs, offline baking and repeatable asset export. FreeCAD for checking parametric dimensions and CAD references. Prefer reproducible build scripts and ship runtime-ready assets.
- Manifold for solid mesh operations on valid inputs. https://github.com/elalish/manifold
- Open CASCADE via an appropriate tested adapter for STEP. Check what metadata and hierarchy survive tessellation. https://github.com/kovacsv/occt-import-js
- Rapier for validated rigid-body interactions where useful. https://rapier.rs/docs/user_guides/javascript/getting_started_js/ . Use explicit engineering constraints for precision editing. Keep small assemblies well scaled. A general collision engine cannot establish correct electrical, gear or fit behavior by itself.
- KiCad and ngspice for independent circuit checks. Read https://www.kicad.org/libraries/license/ before using any library data. Do not require either program on the end user's machine. If unavailable, use hand-derived fixtures and an independent implementation where appropriate.
- Vitest or equivalent for unit and integration checks. Playwright for real UI journeys, screenshots and desktop smoke tests where supported. https://playwright.dev/docs/test-snapshots and https://playwright.dev/docs/api/class-electron
- Electron packaging and isolation. https://www.electronforge.io/ and https://www.electronjs.org/docs/latest/tutorial/security

Keep a small clean separation among document and units, geometry, constraints, ports and simulation, authored content, renderer, UI, storage, desktop bridge and tests. Implement a complete example before generalizing. Avoid a custom game engine, unnecessary backend, large-model download or paid dependency. Minimize runtime packages.

A part definition should carry stable ID and revision, category, localized display name, geometry or generator parameters, units, material and mass model, mounting frames, ports, ratings, behavioral parameters, removal rules, fault definitions, evidence and license. A placed instance gets its own ID, transform, parent, overrides, state and references. A connection carries endpoint IDs, kind, direction if applicable, compatibility rule, route, limits and state. A preset is a normal project plus camera views, authored procedures and tests. Use declarative model references. Never branch simulation on preset title, product brand or hardcoded instance ID.

Use one transactional command path for user changes, tutorial actions, undo and automated tests. Keep previews separate until commit. Allow grouped operations and reversible deletes. Persist meaningful project state separately from transient renderer objects. Rebuild derived data after load. Test duplication of a connected group so internal links are remapped and external links require a deliberate choice.

Autosave locally after meaningful edits, use atomic replacement and rotating backups, detect conflicting edits and offer recovery after an interrupted write. Never overwrite an incompatible newer project. Support schema migrations with fixtures, Save As, recent projects, clean export to a new folder and reopening without the original asset paths. A project containing a missing model must still open in a recoverable state with a precise warning.

Treat imported archives, CAD, labels, images, model definitions and projects as untrusted data. Validate schemas, paths, byte counts, expanded archive size, hierarchy depth, polygon budgets and solver workload. Reject path traversal, unsupported scripts and remote asset loads. Sanitize text and spreadsheet exports. Keep behavior graphs bounded and declarative. No eval, shell execution or arbitrary plugins from projects. Isolate desktop rendering, keep Node access out of the renderer, use a narrow validated file bridge, limit navigation and keep external links explicit. No remote code or silent uploads.

</recommended_implementation>

<performance>

Design for my older Windows desktop. The target profile is an Intel Core i7-2600, 16 GB RAM, GeForce GT 710 with 2 GB VRAM and SATA SSD. Treat this as a target, not a claim about the build host. Verify supported Windows, graphics drivers and runtime combinations. Choose maintained dependencies. Never weaken browser security to force GPU acceleration.

- Aim for stable 30 fps at 1280 × 720 on Low with the complete phone, a useful response to direct manipulation within 100 ms, and a usable first scene in about five seconds on a warm local start. Aim for 60 fps on capable systems. Record actual results with machine, resolution, scene, quality, median and 95th percentile frame time, peak memory if measurable and test length. Never report a target as achieved on hardware you did not test.
- Instance repeated hardware, cache shared geometry, use levels of detail, cap pixel ratio and texture sizes, bake subtle lighting, cull hidden interiors and suspend continuous rendering while idle. Maintain stable selection IDs through batching. Use progressive detail for close inspection. Free GPU resources and worker jobs when switching projects.
- Move heavy mesh operations, large imports and simulation off the UI thread. Provide progress and cancellation. Ignore outdated worker responses using document revision and run ID. Adaptive quality may reduce shadows, reflections and pixel density. It must never change solver accuracy, physical dimensions, input behavior, readability or saved data.
- Detect graphics support before loading. Provide a useful low-power fallback with a selectable 2D assembly drawing, schematic, tree, measurements, diagnostics, save and export when 3D cannot run. Explain the limitation. Test fallback deliberately. Avoid depending on WebGPU or permanent network access.
- Benchmark a 60-second orbit and teardown, a busy assembly with at least 250 placed instances, repeated swaps between ten projects and a long simulated run. Check for leaks, runaway memory, dropped input, stale readings and incorrect behavior after graphics context loss. Repair material regressions.

</performance>

<build_order>

Start with the highest-risk proof. Render and pick a phone layer, fit a fastener, block an invalid removal, detach a connector, calculate a simple circuit, measure it, undo and reopen the project in an actual desktop window. Check rendering and packaging early.

Then complete the shared editor and authoring tools. Build both phones and the first three cross-domain examples. Validate the calculations before scaling the collection. Expand the catalog from reusable parts. Add guided learning, import/export, recovery and accessibility. Test packaging again, profile performance, review screenshots, repair defects and repeat. These are checkpoints within one assignment. Continue without requesting a new prompt.

If something fails, reproduce the smallest case, identify whether the problem is in data, solver, geometry, UI or packaging, repair the source and rerun the failing path plus adjacent regressions. If an optional library fails, replace or remove that dependency while retaining the required feature by another supported method. Keep an honest distinction between release requirements and optional enhancements.

</build_order>

<numerical_acceptance>

Use independent expected values. Store inputs, units, derivation, expected value, tolerance rationale, computed value and error. Compute at full internal precision. Test the displayed result separately. The reference calculation may not call the production solver. Where available, compare representative circuit cases with a separate ngspice run and keep a reproducible netlist.

Use these mandatory fixtures with the stated idealizations. Simple algebraic tests should meet relative error of 0.1% or better with a suitable absolute tolerance near zero. For the specified first-order transient fixtures aim for 1% or better at the listed sample. Verify refinement by halving the time step. Derive tighter or domain-specific tolerance where warranted.

01. A 9 V ideal source across 1,000 ohms gives 9 mA and 81 mW in the resistor. Open the switch and the branch current vanishes. Reverse the voltmeter leads and the sign reverses.
02. A 12 V source with 1 kΩ above and 2 kΩ below an unloaded divider gives 8 V at the midpoint relative to return, with 4 mA through the chain. Add a 2 kΩ load across the lower resistor. The reading becomes 6 V.
03. Two 100 Ω resistors in parallel across 5 V give 50 Ω equivalent, 100 mA total, 50 mA in each branch and 0.5 W total. Remove one branch and check the remaining path.
04. For a specifically configured constant-drop LED model of 2 V with a 5 V source and 330 Ω series resistance expect approximately 9.091 mA. Reverse it within the model's blocking range. Check that it does not emit. Do not apply this expectation to a different diode model.
05. A discharged 100 µF capacitor charged through 10 kΩ by a 5 V step has a 1 s time constant. At 1 s expect about 3.1606 V. After a full charge, a separate discharge experiment from 5 V gives about 1.8394 V at 1 s.
06. A constant 3.7 V nominal source rated 2 Ah contains 7.4 Wh under the idealized assumption. At fixed 80% efficiency and a 2 W output load, the idealized runtime is 2.96 h with no reserve or other losses. The input power is 2.5 W. Do not present this as a real phone battery prediction.
07. A 12-tooth external driver at +120 rpm turning a compatible 36-tooth gear produces −40 rpm, viewed along a common axis. With 0.2 N·m input torque and 90% transmission efficiency the output torque magnitude is 0.54 N·m under the stated steady load. Verify the power ratio.
08. A simple motor with 6 V, 2 Ω, back EMF constant 0.02 V per rad/s and torque constant 0.02 N·m/A has 3 A at stall and 0.06 N·m electromagnetic torque, ignoring current limits. At an imposed 100 rad/s it draws 2 A and produces 0.04 N·m. Enable a current limit in a separate case and verify it changes the result.
09. A thermal node at 25 °C ambient with 5 W dissipation, 4 K/W resistance and 10 J/K capacity approaches 45 °C. Its time constant is 40 s. From ambient at 40 s expect about 37.642 °C. Remove power and verify cooling toward ambient.
10. A fan controller switches on at or above 40 °C and off at or below 35 °C. Feed 34, 38, 40, 38, 35 and 36 °C in sequence. Expect off, off, on, on, off, off. Repeat across pause, save and a documented state restore.
11. A 50 mm converging thin lens with an object 150 mm away has an image distance of 75 mm and signed magnification of −0.5 using the real-positive convention. At the focal distance flag no finite image plane.
12. A tank initially holding 2 L with 0.3 L/s inflow and 0.1 L/s outflow reaches 4 L after 10 s if unconstrained. Test empty and overflow states separately. Account for spilled volume.
13. Verify 25.4 mm equals 1 inch. A solid 10 mm cube has volume 1 cm³. With an explicitly assigned density of 2.7 g/cm³ it has a mass of 2.7 g. A modeled central through-hole must reduce that calculated mass.
14. Explicitly test an ideal source short, contradictory ideal voltage sources, floating probe, missing ground reference where required, incompatible ports, cyclic containment, impossible mate, invalid mesh, zero resistance edge case, missing data, solver nonconvergence and out-of-order worker completion. Each produces the correct constrained result or a specific recoverable status. No NaN leaks, silent guesses or stale green indicators.

Add randomized valid networks, conservation checks, symmetry tests and deliberately broken variants. Verify the tests detect a wrong sign, a missing wire and a wrong unit conversion. Keep these deliberate mutations isolated from the shipping build.

</numerical_acceptance>

<release_gates>

Create a single root command, npm run verify:release, or a documented equivalent if the project uses a different runtime. It must build from source, run the relevant real checks, validate content, produce an evidence summary and return nonzero for failed, missing, skipped or stale required checks. Include a fast development check separately. Never make the release check a script that just reads your own green checkboxes. Record external and visual checks with evidence linked to the actual build. The verifier must reject missing evidence. Manually inspect screenshots and give a truthful visual assessment.

G01 | Launch. Open the packaged application in a clean local profile with no dev server or internet. Confirm the actual 3D phone renders and responds to selection. Create, save, close and reopen a project.

G02 | Reference integrity. Validate product revision, external measurements, at least five service paths, camera dependencies, variant logic, fastener policy and source register. Inspect front, side, back, internal and exploded views. Report every approximation.

G03 | Real teardown. Attempt a blocked removal and verify the named reason. Remove valid prerequisites, keep a tether attached, demonstrate the movement limit, release it, store the part, undo, redo, reassemble correctly and complete checks. Explode, hide and reveal must leave the physical graph unchanged.

G04 | Functional phone. From a working state interrupt camera data while retaining its power. Verify the failed preview and live diagnostic trace. Restore it. Change screen demand and verify the correct direction of input power and runtime change. Demonstrate the phone assembled from separate modules.

G05 | Empty bench. Through public UI controls build a working flashlight from an empty document without importing a preset. Wire it, meter it, vary resistance, reverse polarity, repair it, create a dimensioned enclosure, save as a preset and reopen it for disassembly.

G06 | Original invention. Create a device absent from the shipping preset catalog using the public editor. One possible challenge is a light-sensitive rotating display stand with a custom hollow base, geared motor, sensor, controller, manual override and status indicator. Show that ambient light changes motion, a disconnected driver prevents it, the override works within its designed limits and an oversized replacement interferes. Export it, reopen it in a clean profile, take it apart and rebuild it. Use no device-specific code or private test shortcut.

G07 | Geometry and interfaces. Regenerate a custom housing after editing a dimension. Verify its holes, wall thickness, seating, clearance and bounds. Try a wrong-key plug, reversed connector and mechanically fitting but electrically incompatible module. Confirm precise feedback and reversible edits.

G08 | Calculation integrity. Run all fourteen numerical fixture groups, the additional invariants and independent comparisons. Print observed values and errors. Verify changing rendering quality does not change a result.

G09 | Library. Load and validate every shipped part and preset. Report unique useful definitions, family coverage, tested behaviors, physical constraints and visual-only entries separately. Enforce the 120, 12, 50 and 16 minimums. Run at least one meaningful experiment, teardown and restoration per required preset. No duplicate filler.

G10 | Instruments and learning. Complete at least one full lesson and mystery through the interface. Test all lesson and repair state paths. Verify probes read the selected nodes. Hide the true fault in mystery mode. Check progress persistence and an unfamiliar transfer exercise.

G11 | Interoperability. Import a multi-part GLB and a unitless STL, inspect scale, assign a port and reuse a subassembly. Load the example data pack without editing source. Export the native project, GLB, STL, BOM, guide and screenshot. Reopen exported geometry independently and compare dimensions. Reject a malformed or unsafe pack cleanly.

G12 | Preservation. Exercise at least 100 mixed reversible document edits and compare normalized state before and after undo/redo. Test interrupted saves, backup recovery, missing assets, schema migration, unsupported future version, Unicode paths, spaces, copy to a new location and switching between unsaved projects.

G13 | Usability and visuals. Use normal mouse and keyboard flows. Capture and inspect the intact phone, opened phone, close-up, exploded view, blank bench, custom part, working circuit, fault trace, lesson, invention and narrow layout. Fix clipping, unreadable labels, focus loss, overlapping hit areas, broken camera pivots, z-fighting and unrealistic scale. Check reduced motion and high contrast.

G14 | Performance and resilience. Run the benchmark scenarios, record actual hardware and results, test low graphics and fallback modes, fix serious stalls and crashes, and disclose any target hardware that remains untested. No invented performance figures.

G15 | Distribution. Produce a Windows x64 portable folder with the executable and complete runtime files, plus a ZIP when possible. Test the extracted distribution from a new path. Confirm no secrets, absolute developer paths, external runtime services, missing licenses, debug panels or unwanted outbound requests. State signing status. If Windows execution is unavailable, preserve the build scripts and any usable artifacts, mark Windows verification incomplete and never claim a tested executable.

G16 | Independent final pass. Act as a first-time user starting with an empty profile. Repeat the main journeys without fixtures that prepopulate the desired end state. Change values, part names, insertion order and instance IDs. Confirm the same underlying rules still work. Review errors, screenshots and output artifacts. Repair remaining release blockers, rerun the full check against the final build and print a concise gate-by-gate result in the conversation.

</release_gates>

<delivery>

Place the final build under a clearly named local release directory. Include the source and lockfile in the project, a short README, a one-page Getting Started guide, controls, supported capabilities, known limitations, source register, credits and licenses, pack format and example, numerical validation report, screenshots, benchmark results and the verification command. Keep reports concise and generated from real evidence wherever possible. Do not include private information in logs or screenshots.

In your final response put the exact path to the working launcher first. Give me the shortest way to open it, the first three things worth trying, the actual number of parts and presets, what is physically simulated, what is simplified, the release-check result and any remaining issue. Mention the real test machine and any untested target. If blocked, identify the exact unmet gate, failed command, attempted fixes and saved state. A partial build must be labeled partial.

Start executing now. Keep the work moving through design, code, content, real interaction, inspection, correction and packaging. When deciding whether to stop, ask whether I can open the app offline, understand a familiar device, take it apart, build a different device you did not preprogram, observe a believable failure, explain the cause and save a working result. Prove that with the release gates. Respect real platform limits and stay within the existing budget. Conserve usage by working efficiently while preserving quality and verification.

</delivery>

use minimal credits.
