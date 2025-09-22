"use client";
import * as React from "react";
import { useMemo, useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Tabs,
  Tab,
  Box,
  Stack,
  Chip,
  Button,
  Drawer,
  Divider,
  IconButton,
  Tooltip,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Badge,
  LinearProgress,
  Menu,
  MenuItem,
  TextField,
} from "@mui/material";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import PlayArrow from "@mui/icons-material/PlayArrow";
import Pause from "@mui/icons-material/Pause";
import Check from "@mui/icons-material/Check";
import Settings from "@mui/icons-material/Settings";

/* ───────────────────────── Types & Sample Data ───────────────────────── */
type Stage = "mix" | "bulk" | "divide" | "proof" | "bake" | "cool" | "pack";
type State = "waiting" | "active" | "paused" | "done";

interface Task {
  [x: string]: any;
  id: string;
  item: string; // e.g., "Sourdough"
  stage: Stage;
  station: string; // Mixer A, Proofer P1
  resourceType: "mixer" | "proofer" | "oven" | "pack";
  start: string; // ISO e.g., "2025-09-20T05:00:00-04:00"
  end: string;
  batchSize: number;
  targetUnits: number;
  state: State;
  allergen: string[];
}

const STATION_ORDER = [
  "Mixer A",
  "Mixer B",
  "Proofer P1",
  "Proofer P2",
  "Oven Deck",
  "Pack",
] as const;
const STAGE_COLOR: Record<Stage, string> = {
  mix: "#3b82f6",
  bulk: "#14b8a6",
  divide: "#8b5cf6",
  proof: "#f59e0b",
  bake: "#ef4444",
  cool: "#9ca3af",
  pack: "#10b981",
};

function minutesBetween(a: string, b: string) {
  return Math.max(5, (new Date(b).getTime() - new Date(a).getTime()) / 60000);
}
function minutesFrom(base: string, t: string) {
  return (new Date(t).getTime() - new Date(base).getTime()) / 60000;
}

const demoStart = new Date("2025-09-20T04:00:00-04:00").toISOString();
const demoEnd = new Date("2025-09-20T16:00:00-04:00").toISOString();

const SAMPLE_TASKS: Task[] = [
  {
    id: "t1",
    item: "Sourdough",
    stage: "mix",
    station: "Mixer A",
    resourceType: "mixer",
    start: "2025-09-20T05:00:00-04:00",
    end: "2025-09-20T05:20:00-04:00",
    batchSize: 24,
    targetUnits: 240,
    state: "active",
    allergen: ["gluten"],
  },
  {
    id: "t2",
    item: "Sourdough",
    stage: "bulk",
    station: "Mixer A",
    resourceType: "mixer",
    start: "2025-09-20T05:20:00-04:00",
    end: "2025-09-20T07:20:00-04:00",
    batchSize: 24,
    targetUnits: 240,
    state: "waiting",
    allergen: ["gluten"],
  },
  {
    id: "t3",
    item: "Sourdough",
    stage: "divide",
    station: "Mixer A",
    resourceType: "mixer",
    start: "2025-09-20T07:20:00-04:00",
    end: "2025-09-20T07:35:00-04:00",
    batchSize: 24,
    targetUnits: 240,
    state: "waiting",
    allergen: ["gluten"],
  },
  {
    id: "t4",
    item: "Sourdough",
    stage: "proof",
    station: "Proofer P1",
    resourceType: "proofer",
    start: "2025-09-20T07:35:00-04:00",
    end: "2025-09-20T08:35:00-04:00",
    batchSize: 24,
    targetUnits: 240,
    state: "waiting",
    allergen: ["gluten"],
  },
  {
    id: "t5",
    item: "Sourdough",
    stage: "bake",
    station: "Oven Deck",
    resourceType: "oven",
    start: "2025-09-20T08:40:00-04:00",
    end: "2025-09-20T09:05:00-04:00",
    batchSize: 24,
    targetUnits: 240,
    state: "waiting",
    allergen: ["gluten"],
  },
  {
    id: "t6",
    item: "Sourdough",
    stage: "cool",
    station: "Oven Deck",
    resourceType: "oven",
    start: "2025-09-20T09:05:00-04:00",
    end: "2025-09-20T09:50:00-04:00",
    batchSize: 24,
    targetUnits: 240,
    state: "waiting",
    allergen: ["gluten"],
  },
  {
    id: "t7",
    item: "Sourdough",
    stage: "pack",
    station: "Pack",
    resourceType: "pack",
    start: "2025-09-20T10:00:00-04:00",
    end: "2025-09-20T10:20:00-04:00",
    batchSize: 24,
    targetUnits: 240,
    state: "waiting",
    allergen: ["gluten"],
  },
  {
    id: "t8",
    item: "Guava Tart",
    stage: "mix",
    station: "Mixer B",
    resourceType: "mixer",
    start: "2025-09-20T05:10:00-04:00",
    end: "2025-09-20T05:30:00-04:00",
    batchSize: 12,
    targetUnits: 96,
    state: "active",
    allergen: ["gluten", "dairy"],
  },
  {
    id: "t9",
    item: "Guava Tart",
    stage: "proof",
    station: "Proofer P2",
    resourceType: "proofer",
    start: "2025-09-20T05:35:00-04:00",
    end: "2025-09-20T06:35:00-04:00",
    batchSize: 12,
    targetUnits: 96,
    state: "waiting",
    allergen: ["gluten", "dairy"],
  },
  {
    id: "t10",
    item: "Guava Tart",
    stage: "bake",
    station: "Oven Deck",
    resourceType: "oven",
    start: "2025-09-20T06:40:00-04:00",
    end: "2025-09-20T07:10:00-04:00",
    batchSize: 12,
    targetUnits: 96,
    state: "waiting",
    allergen: ["gluten", "dairy"],
  },
  {
    id: "t11",
    item: "Guava Tart",
    stage: "pack",
    station: "Pack",
    resourceType: "pack",
    start: "2025-09-20T08:00:00-04:00",
    end: "2025-09-20T08:15:00-04:00",
    batchSize: 12,
    targetUnits: 96,
    state: "waiting",
    allergen: ["gluten", "dairy"],
  },
];

/* ───────────────────────── Minimal Plan Board ───────────────────────── */
function TimelineHeader({
  startISO,
  endISO,
}: {
  startISO: string;
  endISO: string;
}) {
  const hours = [] as { label: string; left: number }[];
  const start = new Date(startISO);
  const end = new Date(endISO);
  const totalMin = (end.getTime() - start.getTime()) / 60000;
  for (let h = 0; h <= end.getHours() - start.getHours(); h++) {
    const label = new Date(start.getTime() + h * 60 * 60000).toLocaleTimeString(
      [],
      { hour: "numeric" }
    );
    const left = ((h * 60) / totalMin) * 100;
    hours.push({ label, left });
  }
  return (
    <Box
      position="relative"
      height={28}
      sx={{
        bgcolor: "background.paper",
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      {hours.map((t, i) => (
        <Box
          key={i}
          position="absolute"
          left={`${t.left}%`}
          top={0}
          height={28}
          sx={{ px: 0.5 }}
        >
          <Typography variant="caption" color="text.secondary">
            {t.label}
          </Typography>
          <Box
            sx={{
              width: 1,
              height: 1,
              borderLeft: "1px dashed",
              borderColor: "divider",
            }}
          />
        </Box>
      ))}
    </Box>
  );
}

function TaskBar({ task, base }: { task: Task; base: string }) {
  const total = minutesBetween(base, demoEnd);
  const left = Math.max(0, (minutesFrom(base, task.start) / total) * 100);
  const width = Math.max(
    0.5,
    (minutesBetween(task.start, task.end) / total) * 100
  );
  const color = STAGE_COLOR[task.stage];
  const border =
    task.state === "paused"
      ? "2px dashed #000"
      : task.state === "active"
      ? "2px solid #000"
      : "1px solid rgba(0,0,0,0.2)";
  return (
    <Tooltip
      title={`${task.item} • ${task.stage} • ${new Date(
        task.start
      ).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })}–${new Date(task.end).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })}`}
    >
      <Box
        sx={{
          position: "absolute",
          left: `${left}%`,
          width: `${width}%`,
          minWidth: 40,
          bgcolor: color,
          color: "white",
          borderRadius: 1.5,
          px: 1,
          py: 0.5,
          boxShadow: 1,
          border,
          overflow: "hidden",
          whiteSpace: "nowrap",
          textOverflow: "ellipsis",
        }}
      >
        <Typography variant="caption" sx={{ fontWeight: 600 }}>
          {task.item} · {task.stage}
        </Typography>
      </Box>
    </Tooltip>
  );
}

function PlanBoard() {
  const [tasks, setTasks] = useState<Task[]>(SAMPLE_TASKS);
  const [selected, setSelected] = useState<Task | undefined>();
  const grouped = useMemo(() => {
    const map: Record<string, Task[]> = {};
    for (const s of STATION_ORDER) {
      map[s] = [];
    }
    for (const t of tasks) {
      (map[t.station] ?? (map[t.station] = [])).push(t);
    }
    for (const k of Object.keys(map)) {
      map[k] = map[k].sort((a, b) => a.start.localeCompare(b.start));
    }
    return map;
  }, [tasks]);

  return (
    <Box>
      <TimelineHeader startISO={demoStart} endISO={demoEnd} />
      <Stack spacing={1}>
        {STATION_ORDER.map((station) => (
          <Paper key={station} variant="outlined" sx={{ p: 1 }}>
            <Stack
              direction="row"
              spacing={2}
              alignItems="center"
              sx={{ mb: 1 }}
            >
              <Typography variant="subtitle2">{station}</Typography>
              <Chip
                size="small"
                label={`${grouped[station]?.length || 0} tasks`}
              />
            </Stack>
            <Box
              position="relative"
              sx={{ height: 52 }}
              onClick={(e) => {
                /* background click noop */
              }}
            >
              {(grouped[station] || []).map((t) => (
                <Box
                  key={t.id}
                  onClick={() => setSelected(t)}
                  sx={{ position: "relative" }}
                >
                  <TaskBar task={t} base={demoStart} />
                </Box>
              ))}
            </Box>
          </Paper>
        ))}
      </Stack>

      <Drawer
        anchor="right"
        open={!!selected}
        onClose={() => setSelected(undefined)}
      >
        <Box sx={{ width: 360 }} role="presentation">
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ p: 2 }}
          >
            <Typography variant="h6">Task Detail</Typography>
            <IconButton onClick={() => setSelected(undefined)}>
              <CloseIconFallback />
            </IconButton>
          </Stack>
          <Divider />
          {selected && (
            <Box sx={{ p: 2 }}>
              <Stack spacing={1}>
                <Typography variant="subtitle2">
                  {selected.item} — {selected.stage}
                </Typography>
                <Stack direction="row" spacing={1}>
                  {
                    selected.allegen?.map?.((a: string) => (
                      <Chip key={a} size="small" label={a} />
                    )) /* typo-safe */
                  }
                </Stack>
                <Typography variant="body2">
                  Station: {selected.station}
                </Typography>
                <Typography variant="body2">
                  Schedule:{" "}
                  {new Date(selected.start).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                  –
                  {new Date(selected.end).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </Typography>
                <Typography variant="body2">
                  Batch: {selected.batchSize} · Target Units:{" "}
                  {selected.targetUnits}
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<PlayArrow />}
                    onClick={() => updateState("active")}
                  >
                    Start
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<Pause />}
                    onClick={() => updateState("paused")}
                  >
                    Pause
                  </Button>
                  <Button
                    size="small"
                    color="success"
                    variant="contained"
                    startIcon={<Check />}
                    onClick={() => updateState("done")}
                  >
                    Complete
                  </Button>
                </Stack>
              </Stack>
            </Box>
          )}
        </Box>
      </Drawer>
    </Box>
  );

  function updateState(next: State) {
    if (!selected) return;
    setTasks((prev) =>
      prev.map((t) => (t.id === selected.id ? { ...t, state: next } : t))
    );
  }
}

function CloseIconFallback() {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        width: 18,
        height: 18,
        borderRadius: 1,
        bgcolor: "action.active",
      }}
    />
  );
}

/* ───────────────────────── Smart Bake Sheet ───────────────────────── */
function SmartBakeSheet() {
  const [rows, setRows] = useState(
    SAMPLE_TASKS.filter((t) =>
      ["mix", "proof", "bake", "pack"].includes(t.stage)
    )
  );
  const act = (id: string, state: State) =>
    setRows((r) => r.map((x) => (x.id === id ? { ...x, state } : x)));
  return (
    <Paper variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Item</TableCell>
            <TableCell>Stage</TableCell>
            <TableCell>Station</TableCell>
            <TableCell>Due Next</TableCell>
            <TableCell>Allergens</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id} hover>
              <TableCell>{r.item}</TableCell>
              <TableCell>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: 0.5,
                      bgcolor: STAGE_COLOR[r.stage],
                    }}
                  />
                  <Typography variant="body2">{r.stage}</Typography>
                </Stack>
              </TableCell>
              <TableCell>{r.station}</TableCell>
              <TableCell>
                {new Date(r.end).toLocaleTimeString([], {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </TableCell>
              <TableCell>
                <Stack direction="row" spacing={0.5}>
                  {r.allergen.map((a) => (
                    <Chip key={a} size="small" label={a} />
                  ))}
                </Stack>
              </TableCell>
              <TableCell align="right">
                <Stack direction="row" spacing={1} justifyContent="flex-end">
                  <Button
                    size="small"
                    variant="contained"
                    onClick={() => act(r.id, "active")}
                  >
                    Start
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => act(r.id, "paused")}
                  >
                    Pause
                  </Button>
                  <Button
                    size="small"
                    color="success"
                    variant="contained"
                    onClick={() => act(r.id, "done")}
                  >
                    Done
                  </Button>
                </Stack>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );
}

/* ───────────────────────── Requirements (read‑only demo) ───────────────────────── */
function Requirements() {
  const [filter, setFilter] = useState("");
  const rows = [
    {
      ingredient: "Bread Flour",
      need: "75 kg",
      onHand: "42 kg",
      shortage: "33 kg",
    },
    { ingredient: "Butter", need: "18 kg", onHand: "22 kg", shortage: "0 kg" },
    {
      ingredient: "Guava Paste",
      need: "12 kg",
      onHand: "4 kg",
      shortage: "8 kg",
    },
  ].filter((r) => r.ingredient.toLowerCase().includes(filter.toLowerCase()));
  return (
    <Stack spacing={1}>
      <TextField
        size="small"
        label="Filter"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        sx={{ maxWidth: 320 }}
      />
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Ingredient</TableCell>
            <TableCell>Need</TableCell>
            <TableCell>On Hand</TableCell>
            <TableCell>Shortage</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.ingredient} hover>
              <TableCell>{r.ingredient}</TableCell>
              <TableCell>{r.need}</TableCell>
              <TableCell>{r.onHand}</TableCell>
              <TableCell>
                <Typography
                  color={r.shortage !== "0 kg" ? "error" : "success.main"}
                >
                  {r.shortage}
                </Typography>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Stack>
  );
}

/* ───────────────────────── Shell ───────────────────────── */
export default function ProductionPlanningDemo() {
  const [tab, setTab] = useState(0);
  return (
    <Box>
      <AppBar position="sticky" color="default" elevation={1}>
        <Toolbar>
          <Typography variant="h6" sx={{ flex: 1 }}>
            Production Planning — Demo
          </Typography>
          <Tooltip title="Settings">
            <IconButton>
              <Settings />
            </IconButton>
          </Tooltip>
        </Toolbar>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          variant="scrollable"
          scrollButtons
        >
          <Tab label="Plan Board" />
          <Tab label="Smart Bake Sheet" />
          <Tab label="Requirements" />
          <Tab label="(Future) Reports" />
        </Tabs>
      </AppBar>
      <Box sx={{ p: 2 }}>
        {tab === 0 && <PlanBoard />}
        {tab === 1 && <SmartBakeSheet />}
        {tab === 2 && <Requirements />}
        {tab === 3 && (
          <Typography variant="body2" color="text.secondary">
            KPIs & Closeout coming in next pass.
          </Typography>
        )}
      </Box>
    </Box>
  );
}
