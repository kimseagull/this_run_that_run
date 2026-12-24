from pydantic import BaseModel, Field

class Build(BaseModel):
    parts:dict[str,str]=Field(default_factory=dict,max_length=8)
    cables:list[str]=Field(default_factory=list,max_length=7)
    programs:list[str]=Field(default_factory=list,max_length=2)

