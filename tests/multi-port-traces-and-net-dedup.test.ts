import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { getSimpleRouteJsonFromCircuitJson } from "lib/index"

test("preserves 3+ ports on multi-port source_traces, deduplicates shared source_net ports, and guards empty bounds", () => {
  const circuitJson: AnyCircuitElement[] = [
    {
      type: "pcb_board",
      pcb_board_id: "pcb_board_empty_outline",
      center: { x: 0, y: 0 },
      width: 20,
      height: 12,
      thickness: 1.6,
      material: "fr4",
      num_layers: 2,
      outline: [],
    },
    {
      type: "source_port",
      source_port_id: "sp_1",
      source_component_id: "sc_1",
      name: "p1",
    },
    {
      type: "source_port",
      source_port_id: "sp_2",
      source_component_id: "sc_1",
      name: "p2",
    },
    {
      type: "source_port",
      source_port_id: "sp_3",
      source_component_id: "sc_1",
      name: "p3",
    },
    {
      type: "pcb_port",
      pcb_port_id: "pp_1",
      source_port_id: "sp_1",
      x: -4,
      y: 0,
      layers: ["top"],
    },
    {
      type: "pcb_port",
      pcb_port_id: "pp_2",
      source_port_id: "sp_2",
      x: 0,
      y: 2,
      layers: ["top"],
    },
    {
      type: "pcb_port",
      pcb_port_id: "pp_3",
      source_port_id: "sp_3",
      x: 4,
      y: 0,
      layers: ["bottom"],
    },
    {
      type: "source_trace",
      source_trace_id: "st_multi",
      connected_source_port_ids: ["sp_1", "sp_2", "sp_3"],
      connected_source_net_ids: [],
    },
    {
      type: "source_net",
      source_net_id: "sn_gnd",
      name: "GND",
      member_source_group_ids: [],
    },
    {
      type: "source_trace",
      source_trace_id: "st_gnd_a",
      connected_source_port_ids: ["sp_1", "sp_2"],
      connected_source_net_ids: ["sn_gnd"],
    },
    {
      type: "source_trace",
      source_trace_id: "st_gnd_b",
      connected_source_port_ids: ["sp_2", "sp_3"],
      connected_source_net_ids: ["sn_gnd"],
    },
  ]

  const { simpleRouteJson } = getSimpleRouteJsonFromCircuitJson({ circuitJson })

  expect(simpleRouteJson.bounds).toEqual({
    minX: -10,
    maxX: 10,
    minY: -6,
    maxY: 6,
  })

  const multiTraceConn = simpleRouteJson.connections.find(
    (c) => c.name === "st_multi",
  )
  expect(multiTraceConn?.pointsToConnect.map((p) => p.pointId)).toEqual([
    "pp_1",
    "pp_2",
    "pp_3",
  ])

  const gndConn = simpleRouteJson.connections.find((c) => c.name === "sn_gnd")
  expect(gndConn?.pointsToConnect.map((p) => p.pointId)).toEqual([
    "pp_1",
    "pp_2",
    "pp_3",
  ])

  const emptyBoardLess = getSimpleRouteJsonFromCircuitJson({ circuitJson: [] })
  expect(Number.isFinite(emptyBoardLess.simpleRouteJson.bounds.minX)).toBe(true)
  expect(Number.isFinite(emptyBoardLess.simpleRouteJson.bounds.maxX)).toBe(true)
})
