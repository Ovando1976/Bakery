"use client";
import * as React from "react";
import Link from "next/link";
import {
  Box,
  Stack,
  TextField,
  Grid,
  Card,
  CardHeader,
  CardContent,
  Chip,
  Avatar,
} from "@mui/material";
import { listEmployees } from "@/src/hr/api";

const ORG = "three-little-birds";
const SITE = "main";

export default function PeopleDirectory() {
  const [q, setQ] = React.useState("");
  const [rows, setRows] = React.useState<any[]>([]);
  React.useEffect(() => {
    listEmployees(ORG, SITE).then(setRows).catch(console.error);
  }, []);
  const filtered = rows.filter((r) =>
    `${r.firstName} ${r.lastName}`.toLowerCase().includes(q.toLowerCase())
  );
  return (
    <Box>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <TextField
          label="Search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          size="small"
          sx={{ maxWidth: 360 }}
        />
      </Stack>
      <Grid container spacing={2}>
        {filtered.map((e: any) => (
          <Grid item xs={12} md={4} key={e.id}>
            <Card
              component={Link as any}
              href={`/hr/people/${e.id}`}
              sx={{ textDecoration: "none" }}
            >
              <CardHeader
                avatar={<Avatar src={e.photoUrl}>{e.firstName?.[0]}</Avatar>}
                title={`${e.firstName} ${e.lastName}`}
                subheader={e.stations?.join(" • ")}
              />
              <CardContent>
                <Stack direction="row" spacing={1} flexWrap="wrap">
                  {(e.roles || []).map((r: string) => (
                    <Chip key={r} size="small" label={r} />
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
