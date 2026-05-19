# Database Connection Health Check Report

**Generated on:** 2026-05-20 00:55:09

This report summarizes the health of all database connections configured in the **Agent SQL** project, including Cloud, Local databases, and Imported Files.

## Summary Table

| Category | Connection Name | Database Type | Credentials Check | End-to-End Ingestion | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Cloud | Supabase Cloud DB | `postgresql` | ✅ PASS | ✅ PASS | Active (9 tables) |
| Local | Local Test Postgres | `postgresql` | ✅ PASS | ✅ PASS | Active (3 tables) |
| Local | Local Test MySQL | `mysql` | ✅ PASS | ✅ PASS | Active (3 tables) |
| Local | Local Test MongoDB | `mongodb` | ✅ PASS | ✅ PASS | Active (0 tables) |
| Local | Local Test Redis | `redis` | ✅ PASS | ✅ PASS | Active (5 tables) |
| Local | Local SQLite Database | `sqlite` | ✅ PASS | ✅ PASS | Active (4 tables) |
| Local | Local DuckDB Database | `duckdb` | ✅ PASS | ✅ PASS | Active (3 tables) |
| File Import | Employees Dataset (CSV) | `file` | ✅ PASS | ✅ PASS | Logical table registered |

## Technical Findings & Details

1. **Cloud Connection**: Successfully connected to **Supabase Cloud DB** session pooler, retrieved database schemas, and previewed records.
2. **Local Databases**: Verified standard Docker network adapters for **PostgreSQL**, **MySQL**, **MongoDB**, **Redis**, **SQLite**, and **DuckDB**. All connected successfully and generated consistent metadata schemas.
3. **Import File Connection**: Verified upload of custom CSV datasets, automatic schema detection, conversion into parquet storage format inside Supabase storage buckets, and dynamic data query previewing.
