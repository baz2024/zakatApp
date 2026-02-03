// ZakatCalculatorStepper.jsx
// Ready-to-run React + MUI Stepper-based Zakat calculator skeleton
// Assumes MUI v5 is installed: @mui/material @mui/icons-material

import * as React from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  FormControl,
  FormControlLabel,
  FormHelperText,
  Grid,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Switch,
  TextField,
  Tooltip,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";

// ---- helpers ----
const steps = ["Settings", "Assets", "Debts", "Review & Result"];

const clampNumber = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const formatMoney = (n, currency = "EUR") => {
  const value = Number.isFinite(n) ? n : 0;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    // fallback if unknown currency code
    return `${value.toFixed(2)} ${currency}`;
  }
};

const CURRENCY_SYMBOL = {
  EUR: "€",
  GBP: "£",
  USD: "$",
  AED: "د.إ",
  SAR: "﷼",
};

const defaultState = {
  // Step 1
  currency: "EUR",
  nisabBasis: "gold", // "gold" | "silver"
  zakatRate: 0.025,
  // Optional "prices" if you want to compute nisab; you can replace with live API later
  goldPricePerGram: 65, // placeholder
  silverPricePerGram: 0.75, // placeholder
  // Typical nisab weights (many calculators use 85g gold / 595g silver)
  nisabGoldGrams: 85,
  nisabSilverGrams: 595,

  // Step 2 - Assets
  cashOnHand: "",
  bankAccounts: "",
  goldValue: "",
  silverValue: "",
  useMetalWeight: false,
  goldGrams: "",
  silverGrams: "",
  stocks: "",
  investments: "",
  crypto: "",
  businessInventory: "",
  receivables: "",

  // Step 3 - Debts
  shortTermDebts: "",
  billsTaxesDue: "",
  businessPayables: "",
};

function computeDerived(state) {
  const {
    nisabBasis,
    goldPricePerGram,
    silverPricePerGram,
    nisabGoldGrams,
    nisabSilverGrams,
    useMetalWeight,
  } = state;

  // Assets
  const cash =
    clampNumber(state.cashOnHand) + clampNumber(state.bankAccounts);

  const metalsValue = (() => {
    if (!useMetalWeight) {
      return clampNumber(state.goldValue) + clampNumber(state.silverValue);
    }
    const gold = clampNumber(state.goldGrams) * clampNumber(goldPricePerGram);
    const silver =
      clampNumber(state.silverGrams) * clampNumber(silverPricePerGram);
    return gold + silver;
  })();

  const investments =
    clampNumber(state.stocks) +
    clampNumber(state.investments) +
    clampNumber(state.crypto);

  const business =
    clampNumber(state.businessInventory) + clampNumber(state.receivables);

  const assetsTotal = cash + metalsValue + investments + business;

  // Debts
  const debtsTotal =
    clampNumber(state.shortTermDebts) +
    clampNumber(state.billsTaxesDue) +
    clampNumber(state.businessPayables);

  // Net
  const netZakatable = Math.max(assetsTotal - debtsTotal, 0);

  // Nisab
  const nisab =
    nisabBasis === "gold"
      ? clampNumber(goldPricePerGram) * clampNumber(nisabGoldGrams)
      : clampNumber(silverPricePerGram) * clampNumber(nisabSilverGrams);

  const isAboveNisab = netZakatable >= nisab && nisab > 0;

  const zakatDue = isAboveNisab ? netZakatable * clampNumber(state.zakatRate) : 0;

  return {
    assetsTotal,
    debtsTotal,
    netZakatable,
    nisab,
    isAboveNisab,
    zakatDue,
  };
}

function MoneyField({
  label,
  value,
  onChange,
  currency,
  helperText,
  tooltip,
}) {
  const symbol = CURRENCY_SYMBOL[currency] ?? currency;

  return (
    <FormControl fullWidth>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
        <Typography variant="body2" fontWeight={600}>
          {label}
        </Typography>
        {tooltip ? (
          <Tooltip title={tooltip} arrow>
            <IconButton size="small" aria-label={`${label} info`}>
              <InfoOutlinedIcon fontSize="inherit" />
            </IconButton>
          </Tooltip>
        ) : null}
      </Stack>
      <TextField
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode="decimal"
        placeholder="0.00"
        size="small"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">{symbol}</InputAdornment>
          ),
        }}
      />
      {helperText ? <FormHelperText>{helperText}</FormHelperText> : null}
    </FormControl>
  );
}

function SummaryPanel({ title, currency, items }) {
  return (
    <PaperCard>
      <Typography variant="subtitle1" fontWeight={700}>
        {title}
      </Typography>
      <Divider sx={{ my: 1 }} />
      <List dense disablePadding>
        {items.map((it) => (
          <ListItem key={it.label} disableGutters sx={{ py: 0.25 }}>
            <ListItemText
              primary={it.label}
              secondary={it.secondary}
              primaryTypographyProps={{ variant: "body2" }}
              secondaryTypographyProps={{ variant: "caption" }}
            />
            <Typography variant="body2" fontWeight={700}>
              {formatMoney(it.value, currency)}
            </Typography>
          </ListItem>
        ))}
      </List>
    </PaperCard>
  );
}

function PaperCard({ children }) {
  return (
    <Box
      sx={{
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 2,
        p: 2,
      }}
    >
      {children}
    </Box>
  );
}

export default function ZakatCalculatorStepper() {
  const [activeStep, setActiveStep] = React.useState(0);
  const [state, setState] = React.useState(defaultState);
  const [snack, setSnack] = React.useState({ open: false, message: "" });

  const d = React.useMemo(() => computeDerived(state), [state]);

  const set = (patch) => setState((s) => ({ ...s, ...patch }));

  // Very lightweight step validation (extend as needed)
  const stepHasErrors = React.useMemo(() => {
    if (activeStep === 0) {
      // settings: ensure prices/nisab positive
      const goldOk = clampNumber(state.goldPricePerGram) > 0;
      const silverOk = clampNumber(state.silverPricePerGram) > 0;
      const rateOk = clampNumber(state.zakatRate) > 0 && clampNumber(state.zakatRate) <= 1;
      return !(goldOk && silverOk && rateOk);
    }
    return false;
  }, [activeStep, state]);

  const handleNext = () => {
    if (activeStep < steps.length - 1) setActiveStep((s) => s + 1);
  };

  const handleBack = () => {
    if (activeStep > 0) setActiveStep((s) => s - 1);
  };

  const handleReset = () => {
    setState(defaultState);
    setActiveStep(0);
    setSnack({ open: true, message: "Reset complete." });
  };

  const handleCopyBreakdown = async () => {
    const text = [
      `Currency: ${state.currency}`,
      `Nisab basis: ${state.nisabBasis}`,
      `Assets total: ${formatMoney(d.assetsTotal, state.currency)}`,
      `Debts total: ${formatMoney(d.debtsTotal, state.currency)}`,
      `Net zakatable: ${formatMoney(d.netZakatable, state.currency)}`,
      `Nisab: ${formatMoney(d.nisab, state.currency)}`,
      `Status: ${d.isAboveNisab ? "Above nisab (Zakat due)" : "Below nisab (No Zakat due)"}`,
      `Zakat due: ${formatMoney(d.zakatDue, state.currency)}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setSnack({ open: true, message: "Breakdown copied to clipboard." });
    } catch {
      setSnack({ open: true, message: "Could not copy (clipboard not available)." });
    }
  };

  // ---- Step content ----
  const StepSettings = (
    <Grid container spacing={2}>
      <Grid item xs={12} md={7}>
        <Stack spacing={2}>
          <FormControl fullWidth size="small">
            <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>
              Currency
            </Typography>
            <Select
              value={state.currency}
              onChange={(e) => set({ currency: e.target.value })}
            >
              <MenuItem value="EUR">EUR (€)</MenuItem>
              <MenuItem value="GBP">GBP (£)</MenuItem>
              <MenuItem value="USD">USD ($)</MenuItem>
              <MenuItem value="AED">AED (د.إ)</MenuItem>
              <MenuItem value="SAR">SAR (﷼)</MenuItem>
            </Select>
            <FormHelperText>Used for display formatting.</FormHelperText>
          </FormControl>

          <FormControl fullWidth size="small">
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
              <Typography variant="body2" fontWeight={600}>
                Nisab basis
              </Typography>
              <Tooltip
                title="Many calculators offer gold or silver basis. Silver nisab is often lower, so more people qualify."
                arrow
              >
                <IconButton size="small" aria-label="nisab basis info">
                  <InfoOutlinedIcon fontSize="inherit" />
                </IconButton>
              </Tooltip>
            </Stack>
            <Select
              value={state.nisabBasis}
              onChange={(e) => set({ nisabBasis: e.target.value })}
            >
              <MenuItem value="gold">Gold</MenuItem>
              <MenuItem value="silver">Silver</MenuItem>
            </Select>
          </FormControl>

          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>
                  Zakat rate
                </Typography>
                <TextField
                  size="small"
                  value={state.zakatRate}
                  onChange={(e) => set({ zakatRate: e.target.value })}
                  inputMode="decimal"
                  helperText="Standard is 0.025 (2.5%)."
                />
              </FormControl>
            </Grid>
            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>
                  Gold price / gram
                </Typography>
                <TextField
                  size="small"
                  value={state.goldPricePerGram}
                  onChange={(e) => set({ goldPricePerGram: e.target.value })}
                  inputMode="decimal"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        {CURRENCY_SYMBOL[state.currency] ?? state.currency}
                      </InputAdornment>
                    ),
                  }}
                />
                <FormHelperText>Placeholder value (replace with live price later).</FormHelperText>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>
                  Silver price / gram
                </Typography>
                <TextField
                  size="small"
                  value={state.silverPricePerGram}
                  onChange={(e) => set({ silverPricePerGram: e.target.value })}
                  inputMode="decimal"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        {CURRENCY_SYMBOL[state.currency] ?? state.currency}
                      </InputAdornment>
                    ),
                  }}
                />
                <FormHelperText>Placeholder value (replace with live price later).</FormHelperText>
              </FormControl>
            </Grid>
          </Grid>
        </Stack>
      </Grid>

      <Grid item xs={12} md={5}>
        <SummaryPanel
          title="Nisab preview"
          currency={state.currency}
          items={[
            {
              label: "Nisab threshold",
              value: d.nisab,
              secondary:
                state.nisabBasis === "gold"
                  ? `${state.nisabGoldGrams}g gold × price/gram`
                  : `${state.nisabSilverGrams}g silver × price/gram`,
            },
            {
              label: "Current status",
              value: d.isAboveNisab ? d.netZakatable : 0,
              secondary: d.isAboveNisab
                ? "You’re currently above nisab (based on entered values)."
                : "Enter assets/debts to determine eligibility.",
            },
          ]}
        />
        {stepHasErrors ? (
          <Alert severity="warning" sx={{ mt: 2 }}>
            Check your settings: prices must be &gt; 0, and zakat rate should be between 0 and 1.
          </Alert>
        ) : null}
      </Grid>
    </Grid>
  );

  const StepAssets = (
    <Grid container spacing={2}>
      <Grid item xs={12} md={7}>
        <Stack spacing={2}>
          <Accordion defaultExpanded>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography fontWeight={700}>Cash & Bank</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <MoneyField
                    label="Cash on hand"
                    value={state.cashOnHand}
                    onChange={(v) => set({ cashOnHand: v })}
                    currency={state.currency}
                    tooltip="Physical cash you own."
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <MoneyField
                    label="Bank accounts"
                    value={state.bankAccounts}
                    onChange={(v) => set({ bankAccounts: v })}
                    currency={state.currency}
                    tooltip="Total across current/savings accounts."
                  />
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>

          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography fontWeight={700}>Gold & Silver</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <FormControlLabel
                control={
                  <Switch
                    checked={state.useMetalWeight}
                    onChange={(e) => set({ useMetalWeight: e.target.checked })}
                  />
                }
                label="Enter by weight (grams)"
              />
              <Grid container spacing={2} sx={{ mt: 0.5 }}>
                {!state.useMetalWeight ? (
                  <>
                    <Grid item xs={12} md={6}>
                      <MoneyField
                        label="Gold value"
                        value={state.goldValue}
                        onChange={(v) => set({ goldValue: v })}
                        currency={state.currency}
                        tooltip="Current market value of zakatable gold."
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <MoneyField
                        label="Silver value"
                        value={state.silverValue}
                        onChange={(v) => set({ silverValue: v })}
                        currency={state.currency}
                        tooltip="Current market value of zakatable silver."
                      />
                    </Grid>
                  </>
                ) : (
                  <>
                    <Grid item xs={12} md={6}>
                      <FormControl fullWidth>
                        <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>
                          Gold (grams)
                        </Typography>
                        <TextField
                          size="small"
                          value={state.goldGrams}
                          onChange={(e) => set({ goldGrams: e.target.value })}
                          inputMode="decimal"
                          placeholder="0"
                        />
                        <FormHelperText>
                          Auto-valued using {formatMoney(clampNumber(state.goldPricePerGram), state.currency)} / gram
                        </FormHelperText>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FormControl fullWidth>
                        <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>
                          Silver (grams)
                        </Typography>
                        <TextField
                          size="small"
                          value={state.silverGrams}
                          onChange={(e) => set({ silverGrams: e.target.value })}
                          inputMode="decimal"
                          placeholder="0"
                        />
                        <FormHelperText>
                          Auto-valued using {formatMoney(clampNumber(state.silverPricePerGram), state.currency)} / gram
                        </FormHelperText>
                      </FormControl>
                    </Grid>
                  </>
                )}
              </Grid>
            </AccordionDetails>
          </Accordion>

          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography fontWeight={700}>Stocks & Investments</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <MoneyField
                    label="Stocks / ETFs"
                    value={state.stocks}
                    onChange={(v) => set({ stocks: v })}
                    currency={state.currency}
                    tooltip="Market value of shares/ETFs you own."
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <MoneyField
                    label="Investment funds"
                    value={state.investments}
                    onChange={(v) => set({ investments: v })}
                    currency={state.currency}
                    tooltip="Mutual funds, savings plans (zakatable portion)."
                  />
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>

          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography fontWeight={700}>Crypto</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <MoneyField
                label="Crypto total value"
                value={state.crypto}
                onChange={(v) => set({ crypto: v })}
                currency={state.currency}
                tooltip="Total market value across all wallets/exchanges."
              />
            </AccordionDetails>
          </Accordion>

          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography fontWeight={700}>Business</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <MoneyField
                    label="Business inventory"
                    value={state.businessInventory}
                    onChange={(v) => set({ businessInventory: v })}
                    currency={state.currency}
                    tooltip="Inventory held for sale (at current sale/market value)."
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <MoneyField
                    label="Receivables"
                    value={state.receivables}
                    onChange={(v) => set({ receivables: v })}
                    currency={state.currency}
                    tooltip="Money owed to you that you expect to receive."
                  />
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>
        </Stack>
      </Grid>

      <Grid item xs={12} md={5}>
        <SummaryPanel
          title="Assets summary"
          currency={state.currency}
          items={[
            { label: "Assets total", value: d.assetsTotal, secondary: "Sum of all asset categories." },
            { label: "Net so far", value: d.netZakatable, secondary: "Assets − Debts (debts entered next step)." },
            { label: "Nisab", value: d.nisab, secondary: state.nisabBasis === "gold" ? "Gold basis" : "Silver basis" },
          ]}
        />
      </Grid>
    </Grid>
  );

  const StepDebts = (
    <Grid container spacing={2}>
      <Grid item xs={12} md={7}>
        <Stack spacing={2}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Typography variant="h6">Deductible Debts</Typography>
            <Tooltip
              title="Common approach: include debts payable within the next lunar year."
              arrow
            >
              <IconButton size="small" aria-label="debts info">
                <InfoOutlinedIcon fontSize="inherit" />
              </IconButton>
            </Tooltip>
          </Stack>

          <MoneyField
            label="Short-term debts"
            value={state.shortTermDebts}
            onChange={(v) => set({ shortTermDebts: v })}
            currency={state.currency}
            tooltip="Loans/borrowings due within a year."
          />

          <MoneyField
            label="Bills / taxes due"
            value={state.billsTaxesDue}
            onChange={(v) => set({ billsTaxesDue: v })}
            currency={state.currency}
            tooltip="Upcoming bills, taxes payable soon."
          />

          <MoneyField
            label="Business payables"
            value={state.businessPayables}
            onChange={(v) => set({ businessPayables: v })}
            currency={state.currency}
            tooltip="Amounts you owe suppliers (due soon)."
          />
        </Stack>
      </Grid>

      <Grid item xs={12} md={5}>
        <SummaryPanel
          title="Debts & net"
          currency={state.currency}
          items={[
            { label: "Debts total", value: d.debtsTotal, secondary: "Sum of deductible debts." },
            { label: "Net zakatable", value: d.netZakatable, secondary: "Assets − Debts (minimum 0)." },
            { label: "Nisab", value: d.nisab, secondary: state.nisabBasis === "gold" ? "Gold basis" : "Silver basis" },
          ]}
        />
      </Grid>
    </Grid>
  );

  const StepReview = (
    <Grid container spacing={2}>
      <Grid item xs={12} md={7}>
        <Stack spacing={2}>
          <PaperCard>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="h6" fontWeight={800}>
                Review
              </Typography>
              <Chip
                label={d.isAboveNisab ? "Above nisab ✅" : "Below nisab ❌"}
                variant="outlined"
              />
            </Stack>

            <Divider sx={{ my: 1.5 }} />

            <List dense disablePadding>
              <ListItem disableGutters>
                <ListItemText primary="Assets total" />
                <Typography fontWeight={800}>
                  {formatMoney(d.assetsTotal, state.currency)}
                </Typography>
              </ListItem>
              <ListItem disableGutters>
                <ListItemText primary="Debts total" />
                <Typography fontWeight={800}>
                  {formatMoney(d.debtsTotal, state.currency)}
                </Typography>
              </ListItem>
              <ListItem disableGutters>
                <ListItemText primary="Net zakatable wealth" />
                <Typography fontWeight={800}>
                  {formatMoney(d.netZakatable, state.currency)}
                </Typography>
              </ListItem>
              <ListItem disableGutters>
                <ListItemText
                  primary="Nisab threshold"
                  secondary={state.nisabBasis === "gold" ? "Gold basis" : "Silver basis"}
                />
                <Typography fontWeight={800}>
                  {formatMoney(d.nisab, state.currency)}
                </Typography>
              </ListItem>
              <ListItem disableGutters>
                <ListItemText primary="Zakat rate" />
                <Typography fontWeight={800}>
                  {(clampNumber(state.zakatRate) * 100).toFixed(2)}%
                </Typography>
              </ListItem>
            </List>
          </PaperCard>

          <PaperCard>
            <Typography variant="overline">Your Zakat</Typography>
            <Typography variant="h3" fontWeight={900} sx={{ my: 1 }}>
              {formatMoney(d.zakatDue, state.currency)}
            </Typography>

            {d.isAboveNisab ? (
              <Alert severity="success">
                Zakat is due based on the values entered.
              </Alert>
            ) : (
              <Alert severity="info">
                Zakat is not due (net below nisab based on current entries).
              </Alert>
            )}

            <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap">
              <Button variant="outlined" onClick={handleCopyBreakdown}>
                Copy breakdown
              </Button>
              <Button variant="outlined" onClick={handleReset}>
                Reset
              </Button>
            </Stack>
          </PaperCard>
        </Stack>
      </Grid>

      <Grid item xs={12} md={5}>
        <SummaryPanel
          title="Quick totals"
          currency={state.currency}
          items={[
            { label: "Assets total", value: d.assetsTotal },
            { label: "Debts total", value: d.debtsTotal },
            { label: "Net zakatable", value: d.netZakatable },
            { label: "Zakat due", value: d.zakatDue },
          ]}
        />
      </Grid>
    </Grid>
  );

  const renderStep = () => {
    switch (activeStep) {
      case 0:
        return StepSettings;
      case 1:
        return StepAssets;
      case 2:
        return StepDebts;
      case 3:
        return StepReview;
      default:
        return null;
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack spacing={2}>
        <Box>
          <Typography variant="h4" fontWeight={900}>
            Zakat Calculator
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Guided steps: settings → assets → debts → result (2.5% standard).
          </Typography>
        </Box>

        <Stepper activeStep={activeStep} alternativeLabel>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        <Card>
          <CardContent>
            {renderStep()}
            <Divider sx={{ my: 2 }} />
            <Stack direction="row" spacing={1} justifyContent="space-between">
              <Button variant="outlined" onClick={handleBack} disabled={activeStep === 0}>
                Back
              </Button>

              <Stack direction="row" spacing={1}>
                {activeStep < steps.length - 1 ? (
                  <Button
                    variant="contained"
                    onClick={handleNext}
                    disabled={stepHasErrors}
                  >
                    Next
                  </Button>
                ) : (
                  <Button
                    variant="contained"
                    onClick={() =>
                      setSnack({ open: true, message: "Calculated from your entries." })
                    }
                  >
                    Calculate
                  </Button>
                )}
              </Stack>
            </Stack>

            {stepHasErrors ? (
              <Alert severity="warning" sx={{ mt: 2 }}>
                Please fix the highlighted settings before continuing.
              </Alert>
            ) : null}
          </CardContent>
        </Card>

        <Snackbar
          open={snack.open}
          autoHideDuration={2200}
          onClose={() => setSnack({ open: false, message: "" })}
          message={snack.message}
        />
      </Stack>
    </Container>
  );
}