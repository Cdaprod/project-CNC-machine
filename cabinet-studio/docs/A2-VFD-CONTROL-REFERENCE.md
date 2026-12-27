# A2 VFD terminal reference

Source: A2 series manual v1.80, printed pages 6 and 11–17. The PDF covers the series. Confirm the installed unit and its nameplate before commissioning.

| Terminal | Direction | Function | Rating or limitation |
|---|---|---|---|
| 12V OUT | output | 12 V auxiliary supply | 200 mA maximum |
| 5V OUT | output | Supply for external potentiometer | 50 mA maximum |
| 5V IN | input | Analog frequency reference, 0–5 V | 5 V effective, 6 V maximum |
| 10V IN | input | Analog frequency reference, 0–10 V | 10 V effective, 12 V maximum |
| 20mA IN | input | Analog frequency reference, 0–20 mA | 20 mA effective, 25 mA maximum |
| 5V Fout | output | Frequency signal output | 5 V maximum; waveform and scaling unconfirmed |
| GND | reference | Control circuit 0 V reference | Isolation from PE and other supplies unconfirmed |
| FWD | input | Forward rotation command | Contact circuit ratings unconfirmed |
| REV | input | Reverse rotation command | Contact circuit ratings unconfirmed |
| RST | input | External reset command | Contact circuit ratings unconfirmed |
| D0/+ | input | Preset speed bit 0 or digital increase / forward jog | Mode dependent |
| D1/- | input | Preset speed bit 1 or digital decrease / reverse jog | Mode dependent |
| D2/JOG | input | Preset speed bit 2 or jog enable | Mode dependent |
| Lk | relay output | Normally open relay contact | Contact rating unconfirmed |
| Lb | relay output | Normally closed relay contact | Contact rating unconfirmed |
| Lz | relay common | Common of programmable relay | Contact rating unconfirmed |

## Parameters

| Parameter | Function | Values |
|---|---|---|
| Pn03 | Frequency source | 1 potentiometer; 2 panel buttons; 3 0–5 V; 4 0–10 V; 5 0–20 mA; 6 external digital; 7 multi-segment |
| Pn04 | Command source | 1 panel; 2 external FWD/REV |
| Pn05 | Direction enable | 1 forward only; 2 reverse only; 3 both |
| Pn06 | Stop method | 1 coast; 2 decelerate |
| Pn07 | External restart on power-up | 1 disabled; 2 enabled |
| Pn08 / Pn09 | Acceleration / deceleration time | 0.01–650 s |
| Pn10 / Pn11 | Maximum / minimum runtime frequency | 0.10–400 Hz |
| Pn12 | Rated motor frequency | 10–400 Hz; use motor nameplate |
| Pn28 | Relay output condition | 1 stopped; 2 running; 3 fault; 4 frequency increasing; 5 frequency decreasing; 6 frequency reached |

## Interface notes

- W-VFD-01/02 are proposed analog speed/reference only. Confirm controller output compatibility and polarity.
- W-VFD-03/04 represent proposed KR01 dry-contact run path. W-VFD-05 is a hypothetical internal contact, not a conductor.
- 5V Fout is a possible feedback source. Verify waveform and scaling before any isolated interface.
- Pn28 selects one relay condition at a time. Isolated ESP32 monitoring requires a suitable interface.
- Cooling must be established before spindle operation. No cooling interlock or hardware safety approval is asserted.

The manual uses Lk/Lb/Lz in the basic wiring diagram for NO/NC/common respectively. It does not establish a contact rating in the control-port table. Verify the actual socket and electrical interface before installation. Pn03=4 and Pn04=2 select external 0–10 V and external run commands respectively. These are configuration references, not commissioned settings.
