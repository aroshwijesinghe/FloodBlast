# FloodBlast Field Access Matrix

Roles: **Citizen**, **Donor**, **Officer** (approved TRUSTED), **EOC** (ADMIN).

| Field | Citizen | Donor | Officer | EOC |
|---|---|---|---|---|
| Own SOS coordinates | Read/Write (own) | — | Read (assigned district) | Read |
| Others’ exact SOS coordinates | Map pin only (no raw copy) | Unmet need location rounded to shelter/district | Read verified tickets | Read + export audit |
| Reporter phone | Private by default; `expose_contact` opt-in | Never | Only if opt-in | Read with audit |
| Medical notes / victim triage | Write on own report | Never | Read on verified tickets | Read |
| Officer NIC / badge ID | — | — | Own record | Vetting queue R/W |
| Relief request quantities | Read public unmet | Read + pledge | Read/update linked shelters | Read all |
| Pledge identity (donor phone) | — | Own history | Shelter ops (quantity only) | Full audit |
| Audit logs / broadcasts | — | — | Limited district | Full |

## Rules
1. Never return `reporter_phone` unless `expose_contact=true` or caller is EOC.
2. Donor OTP proves phone possession; do not expose OTP codes outside localhost demo mode.
3. Officer powers require `is_trusted_approved=true`.
4. Medical notes are purpose-limited to rescue/relief — exclude from donor APIs.
