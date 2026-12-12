import sys
import os
import re
import json

# Add backend root to PYTHONPATH
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.database import engine, Base, SessionLocal
from app.db.models import Journal, RankingSource, JournalRanking, JournalMetric, JournalRelation

def parse_js_journals():
    js_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'src', 'data', 'journals.js')
    with open(js_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # Extract JSON-like array from export const journalsData = [...]
    start_idx = content.find('[')
    end_idx = content.rfind(']') + 1
    js_data = content[start_idx:end_idx]

    # Clean JS keys to valid JSON format
    # Quote unquoted keys like id:, title:, abdc:
    js_data = re.sub(r'(\s*)([a-zA-Z0-9_]+)\s*:', r'\1"\2":', js_data)
    # Remove trailing commas
    js_data = re.sub(r',\s*([\]}])', r'\1', js_data)

    journals = json.loads(js_data)
    return journals

def seed():
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Check if already seeded
        if db.query(Journal).count() > 0:
            print("Database already contains records. Skipping seed.")
            return

        print("Seeding Ranking Sources...")
        sources_def = [
            {"code": "abdc", "name": "ABDC — Australian Business Deans Council", "description": "Business journal classification A*, A, B, C"},
            {"code": "abs", "name": "ABS / AJG — Academic Journal Guide", "description": "Chartered Association of Business Schools rating 4*, 4, 3, 2, 1"},
            {"code": "ft50", "name": "FT50 — Financial Times 50", "description": "Top 50 research journals used for business school rankings"},
            {"code": "scimago", "name": "SCImago Journal Rank", "description": "Scopus citation metric quartiles Q1-Q4"},
            {"code": "repec", "name": "RePEc", "description": "Research Papers in Economics ranking"}
        ]
        
        source_map = {}
        for s in sources_def:
            src = RankingSource(code=s["code"], name=s["name"], description=s["description"])
            db.add(src)
            db.flush()
            source_map[s["code"]] = src.id

        journals_raw = parse_js_journals()
        print(f"Loaded {len(journals_raw)} journals from mock dataset.")

        inserted_journals = 0
        inserted_rankings = 0
        inserted_metrics = 0
        inserted_relations = 0

        # Step 1: Insert Journals & Metrics & Rankings
        for item in journals_raw:
            norm_title = re.sub(r'[^\w\s]', '', item['title']).lower().strip()
            j = Journal(
                id=item['id'],
                title=item['title'],
                normalized_title=norm_title,
                issn=item.get('issn'),
                eissn=item.get('eissn'),
                publisher=item.get('publisher'),
                subject=item.get('subject'),
                description=item.get('description')
            )
            db.add(j)
            db.flush()
            inserted_journals += 1

            # Insert Metrics
            metrics_data = item.get('metrics', {})
            m = JournalMetric(
                journal_id=j.id,
                year=2025,
                sjr=metrics_data.get('sjr'),
                h_index=metrics_data.get('hIndex'),
                total_documents=metrics_data.get('totalDocuments'),
                citations=metrics_data.get('citations'),
                cited_documents=metrics_data.get('citedDocuments')
            )
            db.add(m)
            inserted_metrics += 1

            # Insert Current Rankings from rankingSources
            for rs in item.get('rankingSources', []):
                src_code = rs['source'].lower().replace(' / ajg', '').strip()
                if src_code in source_map:
                    year_val = int(rs['year']) if str(rs['year']).isdigit() else 2025
                    rk = JournalRanking(
                        journal_id=j.id,
                        source_id=source_map[src_code],
                        year=year_val,
                        rating=rs['rating']
                    )
                    db.add(rk)
                    inserted_rankings += 1

            # Insert Historical Rankings
            for hist in item.get('history', []):
                h_year = hist.get('year')
                if 'abdc' in hist and 'abdc' in source_map:
                    rk = JournalRanking(
                        journal_id=j.id,
                        source_id=source_map['abdc'],
                        year=h_year,
                        rating=hist['abdc']
                    )
                    db.add(rk)
                    inserted_rankings += 1

                if 'abs' in hist and 'abs' in source_map:
                    rk = JournalRanking(
                        journal_id=j.id,
                        source_id=source_map['abs'],
                        year=h_year,
                        rating=hist['abs']
                    )
                    db.add(rk)
                    inserted_rankings += 1

                if 'scimago' in hist and 'scimago' in source_map:
                    rk = JournalRanking(
                        journal_id=j.id,
                        source_id=source_map['scimago'],
                        year=h_year,
                        rating=hist['scimago']
                    )
                    db.add(rk)
                    inserted_rankings += 1

        db.commit()

        # Step 2: Insert Relations
        for item in journals_raw:
            j_id = item['id']
            for rel_id in item.get('relatedJournalIds', []):
                rel = JournalRelation(journal_id=j_id, related_journal_id=rel_id)
                db.add(rel)
                inserted_relations += 1

        db.commit()

        print("=== MIGRATION SUMMARY ===")
        print(f"Journals imported: {inserted_journals}")
        print(f"Metric records imported: {inserted_metrics}")
        print(f"Ranking records imported: {inserted_rankings}")
        print(f"Relations imported: {inserted_relations}")
        print("Database seed completed successfully!")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    seed()
