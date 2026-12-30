"""GenRank 연동과 별개: 전달된 구조화 주장들을 카탈로그 사양과 비교."""
from urllib.parse import urlparse

def compare_claims(claims, chosen):
    results=[]
    for claim in claims or []:
        spec=chosen.get(claim.part,{})
        actual=spec.get(claim.field)
        source_url=spec.get("source_url")
        manufacturer=((spec.get("source_type")=="manufacturer" or (spec.get("catalog_type")=="reference" and claim.field in spec.get("verified_fields", []))) and isinstance(source_url,str)
                      and urlparse(source_url).scheme=="https" and bool(urlparse(source_url).netloc))
        matches=None
        if spec and (claim.part_id is None or claim.part_id==spec.get("id")) and actual is not None:
            expected=claim.expected
            numeric=lambda v: type(v) in (int,float)
            if numeric(actual) and numeric(expected):
                matches={"eq":lambda:actual==expected,"gte":lambda:actual>=expected,
                         "lte":lambda:actual<=expected}[claim.operator]()
            elif type(actual)==type(expected) and claim.operator=="eq":
                matches=actual==expected
        results.append({"part":claim.part,"part_id":spec.get("id"),"field":claim.field,
                        "operator":claim.operator,"expected":claim.expected,"actual":actual,
                        "matches":matches,"comparison":"unknown" if matches is None else ("match" if matches else "mismatch"),
                        "evidence":"manufacturer_catalog" if manufacturer else "demo_or_unverified",
                        "source_url":source_url if manufacturer else None,
                        "official_verified":False,
                        "note":"공식 자료 여부는 카탈로그의 출처 표시이며 원문 실시간 검증은 하지 않음."})
    return results
