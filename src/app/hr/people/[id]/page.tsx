"use client";
import * as React from "react";
import { useParams } from "next/navigation";
import { getEmployee } from "../../../../hr/api";
import {
  Tabs,
  Tab,
  Box,
  Avatar,
  Stack,
  Typography,
  Chip,
  Paper,
} from "@mui/material";
// ✅ MUI v6 Grid2
import Grid from "@mui/material/Grid2";

const ORG = "three-little-birds";
const SITE = "main";

export default function EmployeeProfile() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = React.useState(0);
  const [emp, setEmp] = React.useState<any>(null);

  React.useEffect(() => {
    let alive = true;
    getEmployee(ORG, SITE, id).then((data) => alive && setEmp(data));
    return () => {
      alive = false;
    };
  }, [id]);

  if (!emp) return null;

  return (
    <Box>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <Avatar src={emp.photoUrl || undefined} sx={{ width: 64, height: 64 }}>
          {emp.firstName?.[0]}
        </Avatar>
        <Box>
          <Typography variant="h5">
            {emp.firstName} {emp.lastName}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 0.5 }} flexWrap="wrap">
            {(emp.roles || []).map((r: string) => (
              <Chip key={r} size="small" label={r} />
            ))}
          </Stack>
        </Box>
      </Stack>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Overview" />
        <Tab label="Skills & Stations" />
        <Tab label="Certs" />
        <Tab label="Timesheet" />
        <Tab label="PTO" />
        <Tab label="Docs" />
      </Tabs>

      {tab === 0 && <Overview emp={emp} />}
      {tab === 1 && <Skills emp={emp} />}
      {tab === 2 && <Certs emp={emp} />}
      {tab === 3 && <Placeholder text="Timesheet UI coming next" />}
      {tab === 4 && <Placeholder text="PTO history" />}
      {tab === 5 && <Placeholder text="Documents & equipment" />}
    </Box>
  );
}

function Overview({ emp }: { emp: any }) {
  return (
    <Grid container spacing={2}>
      {/* ⬇️ no 'item' in Grid2 */}
      <Grid sx={{ width: { xs: "100%", md: "50%" } }}>
        <Paper sx={{ p: 2 }}>
          <Typography variant="subtitle2">Contact</Typography>
          <Typography color="text.secondary">Site: {emp.siteId ?? "—"}</Typography>
          <Typography color="text.secondary">
            Manager: {emp.managerId || "—"}
          </Typography>
        </Paper>
      </Grid>
      <Grid sx={{ width: { xs: "100%", md: "50%" } }}>
        <Paper sx={{ p: 2 }}>
          <Typography variant="subtitle2">Wage</Typography>
          <Typography color="text.secondary">
            {emp.wage?.rate
              ? `$${emp.wage.rate}/${emp.wage?.type ?? "hr"}`
              : "—"}
          </Typography>
        </Paper>
      </Grid>
    </Grid>
  );
}

function Skills({ emp }: { emp: any }) {
  const entries = Object.entries(emp.skills || {});
  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" spacing={1} flexWrap="wrap">
        {entries.length ? (
          entries.map(([k, v]: any) => <Chip key={k} label={`${k}: L${v}`} />)
        ) : (
          <Typography color="text.secondary">No skills recorded</Typography>
        )}
      </Stack>
    </Paper>
  );
}

function Certs({ emp }: { emp: any }) {
  return (
    <Paper sx={{ p: 2 }}>
      <Stack spacing={1}>
        {(emp.certs || []).map((c: any) => (
          <Stack key={`${c.type}-${c.expiry ?? "na"}`} direction="row" spacing={2} alignItems="center">
            <Chip label={c.type} />
            <Typography color="text.secondary">
              Expiry: {c.expiry || "—"}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Paper>
  );
}

function Placeholder({ text }: { text: string }) {
  return (
    <Paper sx={{ p: 3 }}>
      <Typography color="text.secondary">{text}</Typography>
    </Paper>
  );
}