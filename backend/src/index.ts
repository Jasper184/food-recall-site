import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

const FDA_BASE = "https://api.fda.gov/food/enforcement.json";

type FDARecord = {
  recall_number?: string;
  product_description?: string;
  reason_for_recall?: string;
  status?: string;
  classification?: string;
  distribution_pattern?: string;
  recall_initiation_date?: string;
  recalling_firm?: string;
};

export type NormalizedRecall = {
  id: string;
  product: string;
  brand: string;
  reason: string;
  status: string;
  classification: string;
  states: string;
  date: string;
  agency: "FDA";
  url?: string;
};

function normalizeFDA(r: FDARecord): NormalizedRecall {
  return {
    id: r.recall_number ?? "",
    product: r.product_description ?? "",
    brand: r.recalling_firm ?? "",
    reason: r.reason_for_recall ?? "",
    status: r.status ?? "",
    classification: r.classification ?? "",
    states: r.distribution_pattern ?? "",
    date: r.recall_initiation_date ?? "",
    agency: "FDA",
  };
}

app.get("/api/recalls", async (req, res) => {
  try {
    const search = (req.query.search as string)?.trim() || "";
    const limit = Math.min(Math.max(1, Number(req.query.limit) || 10), 50);
    const skip = Math.max(0, Number(req.query.skip) || 0);

    const params = new URLSearchParams();
    params.set("limit", String(limit));
    params.set("skip", String(skip));
    if (search) {
      params.set("search", `product_description:${encodeURIComponent(search)}`);
    }

    const url = `${FDA_BASE}?${params.toString()}`;
    const resp = await fetch(url);
    if (!resp.ok) {
      const text = await resp.text();
      return res.status(resp.status).json({ error: "FDA API error", detail: text });
    }

    const data = (await resp.json()) as { results?: FDARecord[]; meta?: { results?: { total?: number } } };
    const results: FDARecord[] = data.results ?? [];
    const total = data.meta?.results?.total ?? 0;

    const normalized: NormalizedRecall[] = results.map(normalizeFDA);
    res.json({ recalls: normalized, total });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error", message: String(e) });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
