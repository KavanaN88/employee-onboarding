"""python export_schema.py  ->  ../database/schema.sql (generated from the SQLAlchemy models)"""
from sqlalchemy.schema import CreateTable
from sqlalchemy.dialects import postgresql
from app import models
from app.db import Base
sql = "-- PostgreSQL schema\n\n" + "\n".join(str(CreateTable(t).compile(dialect=postgresql.dialect())).strip() + ";\n" for t in Base.metadata.sorted_tables)
open("../database/schema.sql", "w").write(sql); print("wrote ../database/schema.sql")
