import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface FlowBuilderProps {
  flows: any[];
  chatbotId: string;
}

export default function FlowBuilder({ flows, chatbotId }: FlowBuilderProps) {
  const [selectedFlow, setSelectedFlow] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {/* Flow List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {flows.length === 0 ? (
          <div className="col-span-2 text-center text-muted-foreground py-8" data-testid="text-no-flows">
            <i className="fas fa-project-diagram text-4xl mb-4"></i>
            <p className="text-lg mb-2">No conversation flows yet</p>
            <p>Create your first flow using the templates above</p>
          </div>
        ) : (
          flows.map((flow) => (
            <Card key={flow.id} className={`cursor-pointer transition-colors ${
              selectedFlow === flow.id ? 'ring-2 ring-primary' : 'hover:bg-accent'
            }`} onClick={() => setSelectedFlow(flow.id)}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-foreground">{flow.name}</h4>
                  <Badge variant={flow.isActive ? 'default' : 'secondary'}>
                    {flow.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Template: {flow.template}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    Created: {new Date(flow.createdAt).toLocaleDateString()}
                  </span>
                  <Button variant="ghost" size="sm" data-testid={`button-edit-flow-${flow.id}`}>
                    <i className="fas fa-edit"></i>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Flow Builder Canvas */}
      {selectedFlow ? (
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Flow Editor</h3>
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm" data-testid="button-save-flow">
                  <i className="fas fa-save mr-2"></i>
                  Save
                </Button>
                <Button variant="outline" size="sm" data-testid="button-test-flow">
                  <i className="fas fa-play mr-2"></i>
                  Test
                </Button>
              </div>
            </div>
            
            <div className="bg-muted rounded-lg h-96 flex items-center justify-center border-2 border-dashed border-border" data-testid="flow-canvas">
              <div className="text-center text-muted-foreground">
                <i className="fas fa-project-diagram text-4xl mb-4"></i>
                <p className="text-lg mb-2">Visual Flow Builder</p>
                <p>Drag and drop interface would be implemented here</p>
                <p className="text-sm mt-2">Integration with React Flow or similar library</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6">
            <div className="text-center text-muted-foreground py-8" data-testid="text-select-flow">
              <i className="fas fa-mouse-pointer text-4xl mb-4"></i>
              <p className="text-lg mb-2">Select a flow to edit</p>
              <p>Choose a conversation flow from above to start editing</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
