import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Users, Trash2, Link2, Loader2, CheckCircle2, AlertTriangle, ChevronDown, FileJson } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Environment } from "@shared/schema";

interface PatientLinksResponse {
  success: boolean;
  patientLinks?: any;
  error?: string;
  details?: any;
}

interface DeletePatientResponse {
  success: boolean;
  message?: string;
  error?: string;
  details?: any;
}

interface PatientManagementSectionProps {
  environment: Environment;
  jwt: string;
  defaultPatientId?: string;
  defaultAaid?: string;
}

export function PatientManagementSection({
  environment,
  jwt,
  defaultPatientId = "",
  defaultAaid = "",
}: PatientManagementSectionProps) {
  const [patientId, setPatientId] = useState(defaultPatientId);
  const [aaid, setAaid] = useState(defaultAaid);
  const [linksResult, setLinksResult] = useState<PatientLinksResponse | null>(null);
  const [deleteResult, setDeleteResult] = useState<DeletePatientResponse | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const getPatientLinksMutation = useMutation({
    mutationFn: async (): Promise<PatientLinksResponse> => {
      const response = await apiRequest("POST", "/api/patient-links", {
        environment,
        jwt,
        patientId,
        patientAaid: aaid,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setLinksResult(data);
    },
    onError: (error: Error) => {
      setLinksResult({ success: false, error: error.message });
    },
  });

  const deletePatientMutation = useMutation({
    mutationFn: async (): Promise<DeletePatientResponse> => {
      const response = await apiRequest("POST", "/api/delete-patient", {
        environment,
        jwt,
        patientId,
        patientAaid: aaid,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setDeleteResult(data);
      setShowDeleteConfirm(false);
      if (data.success) {
        setLinksResult(null);
      }
    },
    onError: (error: Error) => {
      setDeleteResult({ success: false, error: error.message });
      setShowDeleteConfirm(false);
    },
  });

  const handleGetLinks = () => {
    setLinksResult(null);
    setDeleteResult(null);
    getPatientLinksMutation.mutate();
  };

  const handleDeletePatient = () => {
    setDeleteResult(null);
    deletePatientMutation.mutate();
  };

  const canOperate = jwt?.trim() && patientId?.trim() && aaid?.trim();

  return (
    <Card className="border-card-border">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Users className="h-4 w-4 text-primary" />
          Patient Management
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Look up patient links or delete a patient from CommonWell. Requires a valid JWT token.
        </p>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="mgmt-patient-id" className="text-sm font-medium">
              Patient ID <span className="text-destructive">*</span>
            </Label>
            <Input
              id="mgmt-patient-id"
              data-testid="input-mgmt-patient-id"
              placeholder="e.g., 601, PAT123456"
              value={patientId}
              onChange={(e) => {
                setPatientId(e.target.value);
                setLinksResult(null);
                setDeleteResult(null);
              }}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="mgmt-aaid" className="text-sm font-medium">
              Assigning Authority ID <span className="text-destructive">*</span>
            </Label>
            <Input
              id="mgmt-aaid"
              data-testid="input-mgmt-aaid"
              placeholder="e.g., 2.16.840.1.113883.3.CVS"
              value={aaid}
              onChange={(e) => {
                setAaid(e.target.value);
                setLinksResult(null);
                setDeleteResult(null);
              }}
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleGetLinks}
            disabled={getPatientLinksMutation.isPending || !canOperate}
            className="flex-1"
            data-testid="button-get-patient-links"
          >
            {getPatientLinksMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Link2 className="h-4 w-4 mr-2" />
            )}
            Get Patient Links
          </Button>

          {!showDeleteConfirm ? (
            <Button
              variant="destructive"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={deletePatientMutation.isPending || !canOperate}
              data-testid="button-delete-patient-init"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Patient
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="destructive"
                onClick={handleDeletePatient}
                disabled={deletePatientMutation.isPending}
                data-testid="button-delete-patient-confirm"
              >
                {deletePatientMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  "Confirm Delete"
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deletePatientMutation.isPending}
                data-testid="button-delete-patient-cancel"
              >
                Cancel
              </Button>
            </div>
          )}
        </div>

        {!jwt && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Generate a CommonWell JWT first to enable patient management.
            </AlertDescription>
          </Alert>
        )}

        {/* Patient Links Result */}
        {linksResult && (
          <Alert variant={linksResult.success ? "default" : "destructive"} className={linksResult.success ? "border-primary/30 bg-primary/5" : ""}>
            {linksResult.success ? (
              <CheckCircle2 className="h-4 w-4 text-primary" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            <AlertDescription>
              <div className="space-y-2">
                <div className={`font-medium ${linksResult.success ? "text-primary" : ""}`}>
                  {linksResult.success ? "Patient Links Retrieved" : linksResult.error || "Failed to get patient links"}
                </div>
                
                {linksResult.patientLinks && (
                  <Collapsible defaultOpen>
                    <CollapsibleTrigger className="flex items-center gap-1 text-xs text-primary hover:underline">
                      <ChevronDown className="h-3 w-3" />
                      <FileJson className="h-3 w-3" />
                      View Response
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto max-h-64">
                        {JSON.stringify(linksResult.patientLinks, null, 2)}
                      </pre>
                    </CollapsibleContent>
                  </Collapsible>
                )}

                {linksResult.details && !linksResult.success && (
                  <div className="text-xs text-muted-foreground">
                    {typeof linksResult.details === "object" 
                      ? JSON.stringify(linksResult.details, null, 2).slice(0, 300) + "..."
                      : linksResult.details
                    }
                  </div>
                )}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Delete Result */}
        {deleteResult && (
          <Alert variant={deleteResult.success ? "default" : "destructive"} className={deleteResult.success ? "border-primary/30 bg-primary/5" : ""}>
            {deleteResult.success ? (
              <CheckCircle2 className="h-4 w-4 text-primary" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            <AlertDescription>
              <div className={`font-medium ${deleteResult.success ? "text-primary" : ""}`}>
                {deleteResult.success ? deleteResult.message || "Patient Deleted Successfully" : deleteResult.error || "Failed to delete patient"}
              </div>
              {deleteResult.details && !deleteResult.success && (
                <div className="text-xs text-muted-foreground mt-1">
                  {typeof deleteResult.details === "object" 
                    ? JSON.stringify(deleteResult.details, null, 2).slice(0, 200) + "..."
                    : deleteResult.details
                  }
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
